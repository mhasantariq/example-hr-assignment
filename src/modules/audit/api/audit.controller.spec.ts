import { Test } from '@nestjs/testing';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { AuditController } from './audit.controller';

describe('AuditController', () => {
  it('lists audit logs from service', async () => {
    const service = {
      listAuditLogs: jest.fn().mockReturnValue([{ id: 'a1' }]),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [AuditController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    const controller = moduleRef.get(AuditController);
    expect(controller.list()).toEqual([{ id: 'a1' }]);
  });
});
