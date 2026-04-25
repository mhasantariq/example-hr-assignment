import { Test } from '@nestjs/testing';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { OutboxController } from './outbox.controller';

describe('OutboxController', () => {
  let controller: OutboxController;
  const service = {
    listOutboxEvents: jest.fn(),
    publishOutboxEvent: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [OutboxController],
      providers: [{ provide: TimeoffService, useValue: service }],
    }).compile();
    controller = moduleRef.get(OutboxController);
  });

  it('lists outbox events', () => {
    service.listOutboxEvents.mockReturnValue([{ id: 'o1' }]);
    expect(controller.list()).toEqual([{ id: 'o1' }]);
  });

  it('publishes outbox event', () => {
    service.publishOutboxEvent.mockReturnValue({ published: true });
    expect(controller.publish('o1')).toEqual({ published: true });
  });
});
