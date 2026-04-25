import { HcmClient } from './hcm.client';

describe('HcmClient', () => {
  const client = new HcmClient();

  it('returns terminal failure when requested units exceed threshold', () => {
    const result = client.applyLeave({
      requestId: 'r1',
      employeeId: 'e1',
      locationId: 'l1',
      leaveType: 'annual',
      requestedUnits: 31,
      idempotencyKey: 'k1',
    });
    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        retriable: false,
      }),
    );
  });

  it('returns retryable failure when idempotency key includes retry', () => {
    const result = client.applyLeave({
      requestId: 'r2',
      employeeId: 'e2',
      locationId: 'l1',
      leaveType: 'annual',
      requestedUnits: 2,
      idempotencyKey: 'approve-retry-1',
    });
    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        retriable: true,
      }),
    );
  });

  it('returns success for normal request', () => {
    const result = client.applyLeave({
      requestId: 'r3',
      employeeId: 'e3',
      locationId: 'l1',
      leaveType: 'annual',
      requestedUnits: 2,
      idempotencyKey: 'approve-1',
    });
    expect(result).toEqual({ success: true, retriable: false });
  });
});
