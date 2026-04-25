import { Test } from '@nestjs/testing';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { ApprovalController } from './approval.controller';

describe('ApprovalController', () => {
  let controller: ApprovalController;
  const service = {
    approveRequest: jest.fn(),
    rejectRequest: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [ApprovalController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    controller = moduleRef.get(ApprovalController);
  });

  it('delegates approve to service', () => {
    service.approveRequest.mockReturnValue({ status: 'CONFIRMED' });
    const result = controller.approve('req-1', {
      managerId: 'mgr-1',
      idempotencyKey: 'id-1',
    });
    expect(result).toEqual({ status: 'CONFIRMED' });
    expect(service.approveRequest).toHaveBeenCalledWith({
      requestId: 'req-1',
      managerId: 'mgr-1',
      idempotencyKey: 'id-1',
    });
  });

  it('delegates reject to service', () => {
    service.rejectRequest.mockReturnValue({ status: 'REJECTED' });
    const result = controller.reject('req-2', {
      managerId: 'mgr-2',
      idempotencyKey: 'id-2',
    });
    expect(result).toEqual({ status: 'REJECTED' });
    expect(service.rejectRequest).toHaveBeenCalledWith({
      requestId: 'req-2',
      managerId: 'mgr-2',
      idempotencyKey: 'id-2',
    });
  });
});
