import { Test } from '@nestjs/testing';
import { DatabaseModule } from '../../../database/database.module';
import { MetricsModule } from '../../metrics/metrics.module';
import { TimeoffRepository } from '../infrastructure/timeoff.repository';
import { TimeoffService } from './timeoff.service';
import { HcmClient } from '../../hcm-sync/application/hcm.client';

describe('TimeoffService', () => {
  let service: TimeoffService;

  beforeEach(async () => {
    process.env.DB_PATH = ':memory:';
    const moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule, MetricsModule],
      providers: [TimeoffService, TimeoffRepository, HcmClient],
    }).compile();

    service = moduleRef.get(TimeoffService);
  });

  it('submits request successfully', () => {
    const request = service.submitRequest({
      employeeId: 'emp-100',
      locationId: 'loc-1',
      leaveType: 'annual',
      startDate: '2026-04-01',
      endDate: '2026-04-05',
      requestedUnits: 2,
    });
    expect(request.status).toBe('PENDING_APPROVAL');
  });

  it('rejects overlapping requests', () => {
    service.submitRequest({
      employeeId: 'emp-101',
      locationId: 'loc-1',
      leaveType: 'annual',
      startDate: '2026-04-01',
      endDate: '2026-04-05',
      requestedUnits: 2,
    });
    expect(() =>
      service.submitRequest({
        employeeId: 'emp-101',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-04-04',
        endDate: '2026-04-06',
        requestedUnits: 1,
      }),
    ).toThrow();
  });

  it('supports idempotent rejection', () => {
    const request = service.submitRequest({
      employeeId: 'emp-102',
      locationId: 'loc-1',
      leaveType: 'annual',
      startDate: '2026-04-10',
      endDate: '2026-04-10',
      requestedUnits: 1,
    });
    const first = service.rejectRequest({
      requestId: request.id,
      managerId: 'mgr-1',
      idempotencyKey: 'rejection-key',
    });
    const second = service.rejectRequest({
      requestId: request.id,
      managerId: 'mgr-1',
      idempotencyKey: 'rejection-key',
    });
    expect(first.id).toBe(second.id);
    expect(second.status).toBe('REJECTED');
  });

  it('rejects invalid date range', () => {
    expect(() =>
      service.submitRequest({
        employeeId: 'emp-103',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-04-12',
        endDate: '2026-04-10',
        requestedUnits: 1,
      }),
    ).toThrow('startDate must be before or equal to endDate');
  });

  it('rejects request when local balance is insufficient', () => {
    expect(() =>
      service.submitRequest({
        employeeId: 'emp-104',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-04-20',
        endDate: '2026-04-21',
        requestedUnits: 30,
      }),
    ).toThrow('Insufficient local balance');
  });

  it('allows request across year boundary', () => {
    const request = service.submitRequest({
      employeeId: 'emp-105',
      locationId: 'loc-1',
      leaveType: 'annual',
      startDate: '2026-12-31',
      endDate: '2027-01-02',
      requestedUnits: 2,
    });
    expect(request.status).toBe('PENDING_APPROVAL');
  });
});
