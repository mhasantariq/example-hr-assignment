import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DatabaseService } from '../../../database/database.service';
import {
  TimeoffRequest,
  TimeoffRequestStatus,
} from '../domain/timeoff-request.model';

type BalanceRow = {
  id: string;
  employee_id: string;
  location_id: string;
  leave_type: string;
  available_units: number;
  pending_units: number;
  consumed_units: number;
  last_hcm_sync_token: string | null;
  last_synced_at: string | null;
  version: number;
};

@Injectable()
export class TimeoffRepository {
  constructor(private readonly db: DatabaseService) {}

  createRequest(
    input: Omit<TimeoffRequest, 'id' | 'createdAt' | 'updatedAt' | 'version'>,
  ): TimeoffRequest {
    const id = randomUUID();
    const now = new Date().toISOString();
    this.db.connection
      .prepare(
        `
        INSERT INTO timeoff_requests(
          id, employee_id, location_id, leave_type, start_date, end_date,
          requested_units, reason, status, manager_id, created_at, updated_at, version
        ) VALUES (
          @id, @employeeId, @locationId, @leaveType, @startDate, @endDate,
          @requestedUnits, @reason, @status, @managerId, @createdAt, @updatedAt, @version
        )
        `,
      )
      .run({
        id,
        ...input,
        managerId: input.managerId,
        createdAt: now,
        updatedAt: now,
        version: 1,
      });
    return this.getRequestById(id)!;
  }

  getRequestById(id: string): TimeoffRequest | null {
    const row = this.db.connection
      .prepare('SELECT * FROM timeoff_requests WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!row) {
      return null;
    }
    return this.mapRequestRow(row);
  }

  getRequestsByEmployee(employeeId: string): TimeoffRequest[] {
    const rows = this.db.connection
      .prepare('SELECT * FROM timeoff_requests WHERE employee_id = ?')
      .all(employeeId) as Record<string, unknown>[];
    return rows.map((row) => this.mapRequestRow(row));
  }

  updateRequestStatus(
    requestId: string,
    status: TimeoffRequestStatus,
    managerId: string | null,
  ): TimeoffRequest {
    const request = this.getRequestById(requestId);
    if (!request) {
      throw new Error('Request not found');
    }
    const updatedAt = new Date().toISOString();
    const changes = this.db.connection
      .prepare(
        `
        UPDATE timeoff_requests
        SET status = ?, manager_id = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND version = ?
        `,
      )
      .run(status, managerId, updatedAt, requestId, request.version);
    if (changes.changes === 0) {
      throw new Error('Version conflict');
    }
    return this.getRequestById(requestId)!;
  }

  getOrCreateBalance(
    employeeId: string,
    locationId: string,
    leaveType: string,
  ): BalanceRow {
    const existing = this.db.connection
      .prepare(
        `
        SELECT * FROM timeoff_balances
        WHERE employee_id = ? AND location_id = ? AND leave_type = ?
        `,
      )
      .get(employeeId, locationId, leaveType) as BalanceRow | undefined;
    if (existing) {
      return existing;
    }
    const id = randomUUID();
    this.db.connection
      .prepare(
        `
        INSERT INTO timeoff_balances(id, employee_id, location_id, leave_type, available_units, pending_units, consumed_units)
        VALUES (?, ?, ?, ?, ?, 0, 0)
        `,
      )
      .run(id, employeeId, locationId, leaveType, 20);
    return this.db.connection
      .prepare('SELECT * FROM timeoff_balances WHERE id = ?')
      .get(id) as BalanceRow;
  }

  adjustBalance(
    employeeId: string,
    locationId: string,
    leaveType: string,
    units: number,
  ): void {
    const balance = this.getOrCreateBalance(employeeId, locationId, leaveType);
    const nextAvailable = balance.available_units - units;
    this.db.connection
      .prepare(
        `
        UPDATE timeoff_balances
        SET available_units = ?, consumed_units = consumed_units + ?, updated_at = ?
        WHERE id = ?
        `,
      )
      .run(nextAvailable, units, new Date().toISOString(), balance.id);
  }

  upsertBalanceFromHcm(input: {
    employeeId: string;
    locationId: string;
    leaveType: string;
    availableUnits: number;
    syncToken: string;
  }): void {
    const current = this.getOrCreateBalance(
      input.employeeId,
      input.locationId,
      input.leaveType,
    );
    if (
      current.last_hcm_sync_token &&
      current.last_hcm_sync_token.localeCompare(input.syncToken) > 0
    ) {
      return;
    }
    this.db.connection
      .prepare(
        `
        UPDATE timeoff_balances
        SET available_units = ?, last_hcm_sync_token = ?, last_synced_at = ?, version = version + 1
        WHERE id = ?
        `,
      )
      .run(
        input.availableUnits,
        input.syncToken,
        new Date().toISOString(),
        current.id,
      );
  }

  createAuditLog(input: {
    actorId: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata: Record<string, unknown>;
  }): void {
    this.db.connection
      .prepare(
        `
        INSERT INTO audit_logs(id, actor_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        randomUUID(),
        input.actorId,
        input.actorRole,
        input.action,
        input.entityType,
        input.entityId,
        JSON.stringify(input.metadata),
        new Date().toISOString(),
      );
  }

  createOutboxEvent(input: {
    aggregateType: string;
    aggregateId: string;
    eventType: string;
    payload: Record<string, unknown>;
  }): void {
    this.db.connection
      .prepare(
        `
        INSERT INTO outbox_events(id, aggregate_type, aggregate_id, event_type, payload_json, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'PENDING', ?)
        `,
      )
      .run(
        randomUUID(),
        input.aggregateType,
        input.aggregateId,
        input.eventType,
        JSON.stringify(input.payload),
        new Date().toISOString(),
      );
  }

  listOutboxEvents(): unknown[] {
    return this.db.connection
      .prepare('SELECT * FROM outbox_events ORDER BY created_at DESC')
      .all();
  }

  markOutboxPublished(eventId: string): void {
    this.db.connection
      .prepare(
        `
        UPDATE outbox_events
        SET status = 'PUBLISHED'
        WHERE id = ?
        `,
      )
      .run(eventId);
  }

  saveIdempotentResult(
    scope: string,
    key: string,
    requestHash: string,
    response: unknown,
  ): void {
    this.db.connection
      .prepare(
        `
        INSERT OR REPLACE INTO idempotency_keys(scope, key, request_hash, response_json, created_at)
        VALUES (?, ?, ?, ?, ?)
        `,
      )
      .run(
        scope,
        key,
        requestHash,
        JSON.stringify(response),
        new Date().toISOString(),
      );
  }

  getIdempotentResult(
    scope: string,
    key: string,
  ): Record<string, unknown> | null {
    const row = this.db.connection
      .prepare(
        'SELECT response_json FROM idempotency_keys WHERE scope = ? AND key = ?',
      )
      .get(scope, key) as { response_json: string } | undefined;
    return row
      ? (JSON.parse(row.response_json) as Record<string, unknown>)
      : null;
  }

  createSyncEvent(input: {
    requestId: string | null;
    employeeId: string;
    direction: 'OUTBOUND' | 'INBOUND';
    idempotencyKey: string;
    status: string;
    errorMessage?: string;
    sourceToken?: string;
  }): void {
    this.db.connection
      .prepare(
        `
        INSERT INTO hcm_sync_events(id, request_id, employee_id, direction, idempotency_key, status, error_message, source_token, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        randomUUID(),
        input.requestId,
        input.employeeId,
        input.direction,
        input.idempotencyKey,
        input.status,
        input.errorMessage ?? null,
        input.sourceToken ?? null,
        new Date().toISOString(),
      );
  }

  createReconciliationCase(input: {
    employeeId: string;
    locationId: string;
    leaveType: string;
    reason: string;
  }): string {
    const id = randomUUID();
    this.db.connection
      .prepare(
        `
        INSERT INTO reconciliation_cases(id, employee_id, location_id, leave_type, reason, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'OPEN', ?)
        `,
      )
      .run(
        id,
        input.employeeId,
        input.locationId,
        input.leaveType,
        input.reason,
        new Date().toISOString(),
      );
    return id;
  }

  listReconciliationCases(): unknown[] {
    return this.db.connection
      .prepare('SELECT * FROM reconciliation_cases ORDER BY created_at DESC')
      .all();
  }

  resolveReconciliationCase(caseId: string): void {
    this.db.connection
      .prepare(
        `
        UPDATE reconciliation_cases
        SET status = 'RESOLVED', resolved_at = ?
        WHERE id = ?
        `,
      )
      .run(new Date().toISOString(), caseId);
  }

  listAuditLogs(): unknown[] {
    return this.db.connection
      .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200')
      .all();
  }

  private mapRequestRow(row: Record<string, unknown>): TimeoffRequest {
    return {
      id: String(row.id),
      employeeId: String(row.employee_id),
      locationId: String(row.location_id),
      leaveType: String(row.leave_type),
      startDate: String(row.start_date),
      endDate: String(row.end_date),
      requestedUnits: Number(row.requested_units),
      reason: typeof row.reason === 'string' ? row.reason : null,
      status: row.status as TimeoffRequestStatus,
      managerId: typeof row.manager_id === 'string' ? row.manager_id : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      version: Number(row.version),
    };
  }
}
