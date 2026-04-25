import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { MetricsService } from '../../metrics/metrics.service';
import { HcmClient } from '../../hcm-sync/application/hcm.client';
import {
  TimeoffRequest,
  TimeoffRequestStatus,
  isFinalStatus,
} from '../domain/timeoff-request.model';
import { TimeoffRepository } from '../infrastructure/timeoff.repository';

@Injectable()
export class TimeoffService {
  constructor(
    private readonly repository: TimeoffRepository,
    private readonly hcmClient: HcmClient,
    private readonly metrics: MetricsService,
  ) {}

  submitRequest(input: {
    employeeId: string;
    locationId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    requestedUnits: number;
    reason?: string;
  }): TimeoffRequest {
    this.validateDateRange(input.startDate, input.endDate);
    const existing = this.repository.getRequestsByEmployee(input.employeeId);
    const overlapping = existing.find(
      (request) =>
        request.locationId === input.locationId &&
        request.leaveType === input.leaveType &&
        !isFinalStatus(request.status) &&
        !(
          input.endDate < request.startDate || input.startDate > request.endDate
        ),
    );
    if (overlapping) {
      throw new BadRequestException('Overlapping leave request exists');
    }
    const balance = this.repository.getOrCreateBalance(
      input.employeeId,
      input.locationId,
      input.leaveType,
    );
    if (balance.available_units < input.requestedUnits) {
      throw new BadRequestException('Insufficient local balance');
    }

    const request = this.repository.createRequest({
      ...input,
      reason: input.reason ?? null,
      status: TimeoffRequestStatus.PendingApproval,
      managerId: null,
    });

    this.repository.createAuditLog({
      actorId: input.employeeId,
      actorRole: 'employee',
      action: 'REQUEST_SUBMITTED',
      entityType: 'timeoff_request',
      entityId: request.id,
      metadata: { requestedUnits: request.requestedUnits },
    });
    this.repository.createOutboxEvent({
      aggregateType: 'timeoff_request',
      aggregateId: request.id,
      eventType: 'REQUEST_SUBMITTED',
      payload: request,
    });
    this.metrics.increment('request_submitted');
    return request;
  }

  getRequest(requestId: string): TimeoffRequest {
    const request = this.repository.getRequestById(requestId);
    if (!request) {
      throw new NotFoundException('Timeoff request not found');
    }
    return request;
  }

  approveRequest(input: {
    requestId: string;
    managerId: string;
    idempotencyKey: string;
  }): TimeoffRequest {
    const idempotencyScope = `approve:${input.requestId}`;
    const cached = this.repository.getIdempotentResult(
      idempotencyScope,
      input.idempotencyKey,
    ) as TimeoffRequest | null;
    if (cached) {
      return cached;
    }

    const request = this.getRequest(input.requestId);
    if (request.status !== TimeoffRequestStatus.PendingApproval) {
      throw new BadRequestException('Request is not pending approval');
    }

    const pending = this.repository.updateRequestStatus(
      input.requestId,
      TimeoffRequestStatus.ApprovedPendingHcm,
      input.managerId,
    );
    this.metrics.increment('request_approved_pending_hcm');

    const hcmResult = this.hcmClient.applyLeave({
      requestId: pending.id,
      employeeId: pending.employeeId,
      locationId: pending.locationId,
      leaveType: pending.leaveType,
      requestedUnits: pending.requestedUnits,
      idempotencyKey: input.idempotencyKey,
    });

    if (!hcmResult.success && hcmResult.retriable) {
      this.metrics.increment('hcm_retryable_failure');
      this.repository.createSyncEvent({
        requestId: pending.id,
        employeeId: pending.employeeId,
        direction: 'OUTBOUND',
        idempotencyKey: input.idempotencyKey,
        status: 'RETRYABLE_FAILURE',
        errorMessage: hcmResult.message,
      });
      throw new BadRequestException(
        'HCM temporary failure, retry with same idempotency key',
      );
    }

    const finalStatus = hcmResult.success
      ? TimeoffRequestStatus.Confirmed
      : TimeoffRequestStatus.FailedHcm;
    const finalRequest = this.repository.updateRequestStatus(
      pending.id,
      finalStatus,
      input.managerId,
    );

    this.repository.createSyncEvent({
      requestId: pending.id,
      employeeId: pending.employeeId,
      direction: 'OUTBOUND',
      idempotencyKey: input.idempotencyKey,
      status: hcmResult.success ? 'SUCCESS' : 'FAILED',
      errorMessage: hcmResult.message,
    });

    if (hcmResult.success) {
      this.repository.adjustBalance(
        finalRequest.employeeId,
        finalRequest.locationId,
        finalRequest.leaveType,
        finalRequest.requestedUnits,
      );
      this.repository.createOutboxEvent({
        aggregateType: 'timeoff_request',
        aggregateId: finalRequest.id,
        eventType: 'REQUEST_CONFIRMED',
        payload: finalRequest,
      });
      this.metrics.increment('request_confirmed');
    } else {
      this.repository.createReconciliationCase({
        employeeId: finalRequest.employeeId,
        locationId: finalRequest.locationId,
        leaveType: finalRequest.leaveType,
        reason: `HCM failure: ${hcmResult.message ?? 'Unknown error'}`,
      });
      this.metrics.increment('reconciliation_created');
    }

    this.repository.createAuditLog({
      actorId: input.managerId,
      actorRole: 'manager',
      action: hcmResult.success
        ? 'REQUEST_APPROVED'
        : 'REQUEST_APPROVED_FAILED_HCM',
      entityType: 'timeoff_request',
      entityId: finalRequest.id,
      metadata: { hcm: hcmResult },
    });

    const hash = createHash('sha256')
      .update(JSON.stringify({ input, requestVersion: finalRequest.version }))
      .digest('hex');
    this.repository.saveIdempotentResult(
      idempotencyScope,
      input.idempotencyKey,
      hash,
      finalRequest,
    );
    return finalRequest;
  }

  rejectRequest(input: {
    requestId: string;
    managerId: string;
    idempotencyKey: string;
  }): TimeoffRequest {
    const idempotencyScope = `reject:${input.requestId}`;
    const cached = this.repository.getIdempotentResult(
      idempotencyScope,
      input.idempotencyKey,
    ) as TimeoffRequest | null;
    if (cached) {
      return cached;
    }

    const request = this.getRequest(input.requestId);
    if (request.status !== TimeoffRequestStatus.PendingApproval) {
      throw new BadRequestException('Request is not pending approval');
    }

    const rejected = this.repository.updateRequestStatus(
      input.requestId,
      TimeoffRequestStatus.Rejected,
      input.managerId,
    );
    this.repository.createAuditLog({
      actorId: input.managerId,
      actorRole: 'manager',
      action: 'REQUEST_REJECTED',
      entityType: 'timeoff_request',
      entityId: rejected.id,
      metadata: {},
    });
    this.repository.createOutboxEvent({
      aggregateType: 'timeoff_request',
      aggregateId: rejected.id,
      eventType: 'REQUEST_REJECTED',
      payload: rejected,
    });
    this.repository.saveIdempotentResult(
      idempotencyScope,
      input.idempotencyKey,
      randomUUID(),
      rejected,
    );
    this.metrics.increment('request_rejected');
    return rejected;
  }

  ingestBatch(input: {
    syncToken: string;
    records: Array<{
      employeeId: string;
      locationId: string;
      leaveType: string;
      availableUnits: number;
    }>;
  }): { imported: number; conflicts: number } {
    let conflicts = 0;
    for (const record of input.records) {
      this.repository.upsertBalanceFromHcm({
        ...record,
        syncToken: input.syncToken,
      });
      this.repository.createSyncEvent({
        requestId: null,
        employeeId: record.employeeId,
        direction: 'INBOUND',
        idempotencyKey: `${input.syncToken}:${record.employeeId}:${record.locationId}:${record.leaveType}`,
        status: 'SYNCED',
        sourceToken: input.syncToken,
      });

      const pendingRequests = this.repository
        .getRequestsByEmployee(record.employeeId)
        .filter(
          (request) =>
            request.status === TimeoffRequestStatus.ApprovedPendingHcm,
        );
      if (pendingRequests.length > 0) {
        this.repository.createReconciliationCase({
          employeeId: record.employeeId,
          locationId: record.locationId,
          leaveType: record.leaveType,
          reason:
            'Batch update landed while requests are pending HCM confirmation',
        });
        conflicts += 1;
      }
    }
    this.metrics.increment('hcm_batch_ingested');
    return { imported: input.records.length, conflicts };
  }

  listReconciliationCases(): unknown[] {
    return this.repository.listReconciliationCases();
  }

  resolveReconciliationCase(caseId: string): { resolved: boolean } {
    this.repository.resolveReconciliationCase(caseId);
    this.metrics.increment('reconciliation_resolved');
    return { resolved: true };
  }

  listAuditLogs(): unknown[] {
    return this.repository.listAuditLogs();
  }

  listOutboxEvents(): unknown[] {
    return this.repository.listOutboxEvents();
  }

  publishOutboxEvent(eventId: string): { published: boolean } {
    this.repository.markOutboxPublished(eventId);
    this.metrics.increment('outbox_published');
    return { published: true };
  }

  private validateDateRange(startDate: string, endDate: string): void {
    if (new Date(startDate).getTime() > new Date(endDate).getTime()) {
      throw new BadRequestException(
        'startDate must be before or equal to endDate',
      );
    }
  }
}
