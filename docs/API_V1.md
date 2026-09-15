# NINJA API v1

The public API is versioned under `/api/v1` and uses project-scoped API keys with least-privilege scopes.

## Planned resources

- `POST /api/v1/events` — `events:write`
- `GET /api/v1/metrics` — `metrics:read`
- `GET /api/v1/orders` — `orders:read`
- `GET /api/v1/campaigns` — `campaigns:read`
- `GET /api/v1/attribution` — `attribution:read`

Every response carries a request ID, API version and observed timestamp. Errors are structured and must never expose provider secrets.

## Event contract

Events use the canonical NINJA taxonomy and require `projectId`, `eventId`, `eventName`, and an ISO-8601 `occurredAt`. Optional visitor/session/click/conversion identifiers, UTM values, currency/value and metadata can be supplied.

## Security rules

- API keys are project-scoped and least-privilege.
- Revoked or expired keys are rejected.
- Raw key material must never be returned after creation; UI should show only a masked representation.
- Tenant authorization must be checked before resource access.
- Idempotency must be enforced for event ingestion using the project/event identity.
- Rate limiting and audit logging are mandatory before production release.

This document describes the contract and release gate; it does not claim that all routes are already deployed.
