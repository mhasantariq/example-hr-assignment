import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { APP_GUARD } from '@nestjs/core';
import { RoleGuard } from './common/guards/role.guard';
import { DatabaseModule } from './database/database.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { HcmSyncModule } from './modules/hcm-sync/hcm-sync.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { OutboxModule } from './modules/outbox/outbox.module';
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module';
import { TimeoffRequestModule } from './modules/timeoff-request/timeoff-request.module';
import { AuditModule } from './modules/audit/audit.module';

@Module({
  imports: [
    DatabaseModule,
    MetricsModule,
    TimeoffRequestModule,
    ApprovalModule,
    HcmSyncModule,
    ReconciliationModule,
    AuditModule,
    OutboxModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: RoleGuard,
    },
  ],
})
export class AppModule {}
