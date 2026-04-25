import { Test } from '@nestjs/testing';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

describe('MetricsController', () => {
  it('returns metrics snapshot', async () => {
    const metricsService = {
      snapshot: jest.fn().mockReturnValue({ request_submitted: 2 }),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [MetricsController],
      providers: [{ provide: MetricsService, useValue: metricsService }],
    }).compile();
    const controller = moduleRef.get(MetricsController);
    expect(controller.getMetrics()).toEqual({ request_submitted: 2 });
  });
});
