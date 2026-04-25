import { Module } from '@nestjs/common';
import { HcmClient } from '../hcm-sync/application/hcm.client';
import { MetricsModule } from '../metrics/metrics.module';
import { TimeoffRequestController } from './api/timeoff-request.controller';
import { TimeoffService } from './application/timeoff.service';
import { TimeoffRepository } from './infrastructure/timeoff.repository';

@Module({
  imports: [MetricsModule],
  controllers: [TimeoffRequestController],
  providers: [TimeoffService, TimeoffRepository, HcmClient],
  exports: [TimeoffService],
})
export class TimeoffRequestModule {}
