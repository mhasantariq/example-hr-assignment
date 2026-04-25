import { Module } from '@nestjs/common';
import { ApprovalController } from './api/approval.controller';
import { TimeoffRequestModule } from '../timeoff-request/timeoff-request.module';

@Module({
  imports: [TimeoffRequestModule],
  controllers: [ApprovalController],
})
export class ApprovalModule {}
