import { Test } from '@nestjs/testing';
import { TimeoffService } from '../application/timeoff.service';
import { TimeoffRequestController } from './timeoff-request.controller';

describe('TimeoffRequestController', () => {
  let controller: TimeoffRequestController;
  const service = {
    submitRequest: jest.fn(),
    getRequest: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [TimeoffRequestController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    controller = moduleRef.get(TimeoffRequestController);
  });

  it('delegates create to service', () => {
    service.submitRequest.mockReturnValue({ id: 'r1' });
    const dto = {
      employeeId: 'e1',
      locationId: 'l1',
      leaveType: 'annual',
      startDate: '2026-01-01',
      endDate: '2026-01-02',
      requestedUnits: 1,
    };
    expect(controller.create(dto)).toEqual({ id: 'r1' });
    expect(service.submitRequest).toHaveBeenCalledWith(dto);
  });

  it('delegates getById to service', () => {
    service.getRequest.mockReturnValue({ id: 'r1' });
    expect(controller.getById('r1')).toEqual({ id: 'r1' });
    expect(service.getRequest).toHaveBeenCalledWith('r1');
  });
});
