import { Test } from '@nestjs/testing';
import { DatabaseModule } from '../../../database/database.module';
import { TimeoffRequestStatus } from '../domain/timeoff-request.model';
import { TimeoffRepository } from './timeoff.repository';

describe('TimeoffRepository', () => {
  let repository: TimeoffRepository;

  beforeEach(async () => {
    process.env.DB_PATH = ':memory:';
    const moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [TimeoffRepository],
    }).compile();
    repository = moduleRef.get(TimeoffRepository);
  });

  it('creates and fetches request', () => {
    const request = repository.createRequest({
      employeeId: 'emp-900',
      locationId: 'loc-9',
      leaveType: 'annual',
      startDate: '2026-01-01',
      endDate: '2026-01-02',
      requestedUnits: 1,
      reason: null,
      status: TimeoffRequestStatus.PendingApproval,
      managerId: null,
    });
    const fetched = repository.getRequestById(request.id);
    expect(fetched?.id).toBe(request.id);
  });

  it('throws if request is missing on status update', () => {
    expect(() =>
      repository.updateRequestStatus(
        'unknown-id',
        TimeoffRequestStatus.Rejected,
        'mgr-1',
      ),
    ).toThrow('Request not found');
  });

  it('ignores stale HCM sync token updates', () => {
    repository.upsertBalanceFromHcm({
      employeeId: 'emp-901',
      locationId: 'loc-9',
      leaveType: 'annual',
      availableUnits: 40,
      syncToken: 'token-200',
    });
    repository.upsertBalanceFromHcm({
      employeeId: 'emp-901',
      locationId: 'loc-9',
      leaveType: 'annual',
      availableUnits: 10,
      syncToken: 'token-100',
    });

    const balance = repository.getOrCreateBalance('emp-901', 'loc-9', 'annual');
    expect(balance.available_units).toBe(40);
  });
});
