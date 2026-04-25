import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { GlobalExceptionFilter } from './../src/common/filters/global-exception.filter';
import { CorrelationIdInterceptor } from './../src/common/interceptors/correlation-id.interceptor';

type RequestResponse = { id: string; status: string };

describe('Timeoff Microservice (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalInterceptors(new CorrelationIdInterceptor());
    await app.init();
  });

  it('GET /api returns health', () => {
    return request(app.getHttpServer()).get('/api').expect(200).expect({
      status: 'ok',
      service: 'timeoff-microservice',
    });
  });

  it('submits and confirms a request through approval', async () => {
    const created = (await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .set('x-user-role', 'employee')
      .send({
        employeeId: 'emp-1',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-05-01',
        endDate: '2026-05-03',
        requestedUnits: 2,
      })
      .expect(201)) as { body: RequestResponse };

    const approved = (await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/approve`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-1',
        idempotencyKey: 'approve-1',
      })
      .expect(201)) as { body: RequestResponse };

    expect(approved.body.status).toBe('CONFIRMED');
  });

  it('supports idempotent reject calls', async () => {
    const created = (await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .set('x-user-role', 'employee')
      .send({
        employeeId: 'emp-2',
        locationId: 'loc-1',
        leaveType: 'sick',
        startDate: '2026-06-01',
        endDate: '2026-06-01',
        requestedUnits: 1,
      })
      .expect(201)) as { body: RequestResponse };

    const first = (await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/reject`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-2',
        idempotencyKey: 'reject-1',
      })
      .expect(201)) as { body: RequestResponse };

    const second = (await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/reject`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-2',
        idempotencyKey: 'reject-1',
      })
      .expect(201)) as { body: RequestResponse };

    expect(first.body.id).toBe(second.body.id);
    expect(second.body.status).toBe('REJECTED');
  });

  it('creates reconciliation case when HCM returns terminal failure', async () => {
    await request(app.getHttpServer())
      .post('/api/integrations/hcm/balances/batch')
      .set('x-user-role', 'ops')
      .send({
        syncToken: 'token-fail-1',
        records: [
          {
            employeeId: 'emp-3',
            locationId: 'loc-1',
            leaveType: 'annual',
            availableUnits: 90,
          },
        ],
      })
      .expect(201);

    const created = (await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .set('x-user-role', 'employee')
      .send({
        employeeId: 'emp-3',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-08-01',
        endDate: '2026-08-31',
        requestedUnits: 31,
      })
      .expect(201)) as { body: RequestResponse };

    const approved = (await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/approve`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-3',
        idempotencyKey: 'approve-fail-1',
      })
      .expect(201)) as { body: RequestResponse };

    expect(approved.body.status).toBe('FAILED_HCM');

    const cases = (await request(app.getHttpServer())
      .get('/api/ops/reconciliation/cases')
      .set('x-user-role', 'ops')
      .expect(200)) as { body: unknown[] };

    expect(cases.body.length).toBeGreaterThan(0);
  });

  it('ingests batch updates and exposes reconciliation list', async () => {
    await request(app.getHttpServer())
      .post('/api/integrations/hcm/balances/batch')
      .set('x-user-role', 'ops')
      .send({
        syncToken: 'token-001',
        records: [
          {
            employeeId: 'emp-4',
            locationId: 'loc-2',
            leaveType: 'annual',
            availableUnits: 18,
          },
        ],
      })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/ops/reconciliation/cases')
      .set('x-user-role', 'ops')
      .expect(200);
  });

  it('returns 403 when role header is missing on protected endpoint', async () => {
    await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .send({
        employeeId: 'emp-401',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-10-01',
        endDate: '2026-10-01',
        requestedUnits: 1,
      })
      .expect(403);
  });

  it('returns retryable HCM error when idempotency key includes retry', async () => {
    const created = (await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .set('x-user-role', 'employee')
      .send({
        employeeId: 'emp-500',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-10-10',
        endDate: '2026-10-12',
        requestedUnits: 2,
      })
      .expect(201)) as { body: RequestResponse };

    const response = (await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/approve`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-5',
        idempotencyKey: 'approve-retry-001',
      })
      .expect(400)) as { body: { message: string } };

    expect(response.body.message).toContain(
      'HCM temporary failure, retry with same idempotency key',
    );
  });

  it('lists audit/outbox/metrics and resolves reconciliation case', async () => {
    await request(app.getHttpServer())
      .post('/api/integrations/hcm/balances/batch')
      .set('x-user-role', 'ops')
      .send({
        syncToken: 'token-fail-ops-1',
        records: [
          {
            employeeId: 'emp-ops-1',
            locationId: 'loc-1',
            leaveType: 'annual',
            availableUnits: 90,
          },
        ],
      })
      .expect(201);

    const created = (await request(app.getHttpServer())
      .post('/api/timeoff/requests')
      .set('x-user-role', 'employee')
      .send({
        employeeId: 'emp-ops-1',
        locationId: 'loc-1',
        leaveType: 'annual',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        requestedUnits: 31,
      })
      .expect(201)) as { body: RequestResponse };

    await request(app.getHttpServer())
      .post(`/api/timeoff/requests/${created.body.id}/approve`)
      .set('x-user-role', 'manager')
      .send({
        managerId: 'mgr-ops',
        idempotencyKey: 'approve-fail-ops-1',
      })
      .expect(201);

    const casesResponse = (await request(app.getHttpServer())
      .get('/api/ops/reconciliation/cases')
      .set('x-user-role', 'ops')
      .expect(200)) as { body: Array<{ id: string; status: string }> };

    const openCase = casesResponse.body.find((item) => item.status === 'OPEN');
    expect(openCase).toBeDefined();

    await request(app.getHttpServer())
      .post(`/api/ops/reconciliation/cases/${openCase?.id ?? ''}/resolve`)
      .set('x-user-role', 'ops')
      .expect(201);

    const auditResponse = (await request(app.getHttpServer())
      .get('/api/ops/audit-logs')
      .set('x-user-role', 'ops')
      .expect(200)) as { body: unknown[] };
    expect(auditResponse.body.length).toBeGreaterThan(0);

    const outboxResponse = (await request(app.getHttpServer())
      .get('/api/ops/outbox')
      .set('x-user-role', 'ops')
      .expect(200)) as { body: Array<{ id: string }> };
    expect(outboxResponse.body.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .post(`/api/ops/outbox/${outboxResponse.body[0]?.id ?? ''}/publish`)
      .set('x-user-role', 'ops')
      .expect(201);

    const metricsResponse = (await request(app.getHttpServer())
      .get('/api/ops/metrics')
      .set('x-user-role', 'ops')
      .expect(200)) as { body: Record<string, number> };
    expect(metricsResponse.body.request_submitted).toBeGreaterThanOrEqual(1);
  });

  afterEach(async () => {
    await app.close();
  });
});
