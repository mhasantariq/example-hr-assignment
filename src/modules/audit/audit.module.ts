import { Module } from '@nestjs/common';
import { TimeoffRequestModule } from '../timeoff-request/timeoff-request.module';
import { AuditController } from './api/audit.controller';

@Module({
  imports: [TimeoffRequestModule],
  controllers: [AuditController],
})
export class AuditModule {}
