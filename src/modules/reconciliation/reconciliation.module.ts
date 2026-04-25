import { Module } from '@nestjs/common';
import { TimeoffRequestModule } from '../timeoff-request/timeoff-request.module';
import { ReconciliationController } from './api/reconciliation.controller';

@Module({
  imports: [TimeoffRequestModule],
  controllers: [ReconciliationController],
})
export class ReconciliationModule {}
