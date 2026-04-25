import { Test } from '@nestjs/testing';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { ReconciliationController } from './reconciliation.controller';

describe('ReconciliationController', () => {
  let controller: ReconciliationController;
  const service = {
    listReconciliationCases: jest.fn(),
    resolveReconciliationCase: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [ReconciliationController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    controller = moduleRef.get(ReconciliationController);
  });

  it('lists reconciliation cases', () => {
    service.listReconciliationCases.mockReturnValue([{ id: 'c1' }]);
    expect(controller.list()).toEqual([{ id: 'c1' }]);
  });

  it('resolves reconciliation case', () => {
    service.resolveReconciliationCase.mockReturnValue({ resolved: true });
    expect(controller.resolve('c1')).toEqual({ resolved: true });
  });
});
