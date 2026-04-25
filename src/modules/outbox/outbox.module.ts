import { Module } from '@nestjs/common';
import { TimeoffRequestModule } from '../timeoff-request/timeoff-request.module';
import { OutboxController } from './api/outbox.controller';

@Module({
  imports: [TimeoffRequestModule],
  controllers: [OutboxController],
})
export class OutboxModule {}
