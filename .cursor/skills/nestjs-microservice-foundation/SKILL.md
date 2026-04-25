---
name: nestjs-microservice-foundation
description: Build and evolve NestJS microservices using clean module boundaries, explicit state transitions, defensive consistency, and test-first reliability. Use when implementing APIs, domain workflows, HCM integrations, or refactors in this project.
---

# NestJS Microservice Foundation

## Purpose
Use this skill to keep implementation consistent with the project architecture for time-off workflows and HCM synchronization.

## Apply This Skill When
- Adding or changing feature modules under `src/modules/`.
- Implementing request lifecycle transitions or approval logic.
- Integrating with external systems (HCM realtime or batch).
- Writing persistence logic requiring transactional consistency.
- Adding tests for edge cases and reliability paths.

## Required Implementation Pattern

1. Model the workflow state transition first.
2. Define/adjust DTOs and controller endpoints in `api/`.
3. Implement use-case orchestration in `application/`.
4. Put invariants and business rules in `domain/`.
5. Keep external calls and repositories in `infrastructure/`.
6. Add or update tests (unit + integration/e2e as needed).

## Reliability Checklist

- [ ] Idempotency for mutating operations
- [ ] Optimistic locking/version checks where concurrency matters
- [ ] Transaction for multi-entity consistency writes
- [ ] Explicit retry policy for transient failures only
- [ ] Reconciliation path for ambiguity/conflicts
- [ ] Correlation ID in logs and outbound calls

## Coding Guidelines

- Favor constructor DI with interfaces/tokens for adapters.
- Keep controllers thin; avoid business logic in controllers.
- Use explicit status enums and typed errors.
- Avoid hidden side effects; emit domain events intentionally.
- Make failure behavior explicit and observable.

## Test Expectations

- Unit: domain policies, validators, transition guards.
- Integration: transactional repository behavior and dedup constraints.
- E2E: submit -> approval -> HCM success/failure -> reconciliation branch.

## Done Criteria

- Workflow behavior is deterministic under retries and concurrency.
- New behavior is covered by targeted tests.
- Logs and errors are actionable for operators.

