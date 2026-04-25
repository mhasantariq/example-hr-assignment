import { Module } from '@nestjs/common';
import { TimeoffRequestModule } from '../timeoff-request/timeoff-request.module';
import { HcmSyncController } from './api/hcm-sync.controller';

@Module({
  imports: [TimeoffRequestModule],
  controllers: [HcmSyncController],
})
export class HcmSyncModule {}
