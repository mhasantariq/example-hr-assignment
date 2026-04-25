# Example-HR Time-Off Microservice

Time-off request microservice built with NestJS.  
This service manages request lifecycle, HCM sync behavior, reconciliation, and operational visibility endpoints.

## What This Service Does

- Handles employee time-off request submission.
- Supports manager approval/rejection workflow.
- Simulates HCM realtime validation/commit outcomes.
- Ingests HCM batch balance snapshots.
- Creates and resolves reconciliation cases for sync conflicts/failures.
- Exposes operational endpoints (metrics, audit logs, outbox view/publish).

## Architecture Summary

Feature modules:

- `timeoff-request`
- `approval`
- `hcm-sync`
- `reconciliation`
- `audit`
- `outbox`
- `metrics`

Cross-cutting:

- Global exception filter
- Role guard (`x-user-role` header)
- Correlation ID interceptor
- SQLite-backed repository layer (`better-sqlite3`)

## API and Swagger

Base URL:

- `http://localhost:3000/api`

Swagger UI:

- `http://localhost:3000/api/docs`

Role simulation header:

- Header name: `x-user-role`
- Values: `employee`, `manager`, `ops`

## Local Setup

From project root:

```bash
npm install
```

Start app in watch mode:

```bash
npm run start:dev
```

Build:

```bash
npm run build
```

## Test Commands

```bash
# lint
npm run lint

# unit + integration tests
npm run test

# e2e tests
npm run test:e2e

# coverage
npm run test:cov
```

Coverage HTML report:

- `coverage/lcov-report/index.html`

## Test Flows and Edge Cases

Detailed simulation runbook and edge-case notes are maintained in the project documentation vault.

## Known Local Issue (Windows)

If you see:

- `ERR_DLOPEN_FAILED`
- `better-sqlite3 ... compiled against a different Node.js version`

Fix sequence:

1. Stop running Node processes.
2. Confirm runtime: `node -v`
3. Rebuild native module: `npm rebuild better-sqlite3`
4. Restart service/tests.

If rebuild still fails, reinstall dependencies:

```bash
rm -rf node_modules package-lock.json
npm install
```

## Current Status

- Core lifecycle and sync MVP implemented.
- Swagger enabled for all routes.
- Automated test suite expanded with e2e + unit/controller/common-layer tests.
- Coverage substantially improved, with additional hardening still possible (timezone/DST, deeper concurrency, richer outbox worker semantics).
