import { Test } from '@nestjs/testing';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { HcmSyncController } from './hcm-sync.controller';

describe('HcmSyncController', () => {
  it('delegates batch ingest to service', async () => {
    const service = {
      ingestBatch: jest.fn().mockReturnValue({ imported: 1, conflicts: 0 }),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [HcmSyncController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    const controller = moduleRef.get(HcmSyncController);
    const dto = {
      syncToken: 't-1',
      records: [
        {
          employeeId: 'e1',
          locationId: 'l1',
          leaveType: 'annual',
          availableUnits: 12,
        },
      ],
    };
    expect(controller.ingestBatch(dto)).toEqual({ imported: 1, conflicts: 0 });
    expect(service.ingestBatch).toHaveBeenCalledWith(dto);
  });
});
