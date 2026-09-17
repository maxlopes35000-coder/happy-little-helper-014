# Stage 13 — E2E and Production Gates

Stage 13 defines the final evidence boundary between automated regression coverage and a production release decision.

## Required evidence

The release decision requires explicit results for:

- build
- TypeScript
- unit/regression tests
- lint
- security regression tests
- E2E/smoke validation
- migration review
- rollback target
- known blocking regression review

## Evidence states

- `pass`: executed and verified successfully
- `fail`: executed and failed
- `blocked`: execution could not occur because an external dependency or environment is unavailable
- missing: no evidence exists

A blocked dependency is never converted to `pass` by assumption.

## Critical-flow E2E scope

When the required runtime dependencies are available, E2E validation must cover the highest-risk paths without mutating unrelated areas:

1. authentication/session boundary
2. tenant isolation and authorization
3. tracking event ingestion and persistence
4. attribution/commerce data integrity
5. checkout/payment boundary
6. API V1 authentication, scope and project isolation
7. Creator persistence/render state transitions
8. production error handling and observability

External providers that cannot be exercised in the current environment remain explicitly `blocked`.

## Release decision

The platform may be considered release-ready only when every required gate has a `pass` result and migration/rollback/regression evidence is present. Any `fail`, `blocked`, or missing evidence prevents a green release decision.

This document does not claim that external-provider E2E has executed. Execution evidence must come from CI or an equivalent auditable runtime.
