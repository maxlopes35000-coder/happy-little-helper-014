# NINJA PROMAX Public API V1

The public API is versioned under `/api/v1/*`. V1 is designed around explicit contracts, project isolation, auditable requests, and evidence-aware responses.

## Authentication

Send a project-scoped API key using:

`Authorization: Bearer ninja_live_...`

Keys are never stored as plaintext. The server stores a SHA-256 digest, checks lifecycle state (active, expired, revoked), validates the `ninja_live_` format, and authorizes the required scope before accessing project data.

Never send API keys in URLs, logs, client-visible error messages, or response bodies.

## Scopes

- `events:write` — ingest events.
- `metrics:read` — read metrics.
- `orders:read` — read sanitized order data.
- `campaigns:read` — read campaign data.
- `attribution:read` — read attribution data.

A key is bound to exactly one project. A `projectId` supplied by a request must match the key's project or the request is rejected with `403 FORBIDDEN`.

## Versioned envelope

Success responses contain:

```json
{
  "data": {},
  "requestId": "req_...",
  "meta": {
    "requestId": "req_...",
    "version": "v1",
    "observedAt": "2026-09-17T12:00:00.000Z"
  }
}
```

Errors contain the same trace/version metadata plus:

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Human-readable safe message",
    "requestId": "req_..."
  },
  "requestId": "req_...",
  "meta": {
    "requestId": "req_...",
    "version": "v1",
    "observedAt": "2026-09-17T12:00:00.000Z"
  }
}
```

Supported error codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `NOT_IMPLEMENTED`, `INTERNAL_ERROR`.

## Event ingestion

The canonical event contract requires `projectId`, `eventId`, `eventName`, `occurredAt`, `visitorId`, and `sessionId`.

Supported event names:

`page_view`, `landing_view`, `button_click`, `lead`, `checkout_start`, `purchase`, `refund`, `subscription`, `download`, `login`, `lesson_started`, `lesson_completed`, `custom_event`.

Optional fields include `clickId`, `conversionId`, `valueCents`, `currency`, `utm`, and `metadata`.

Accepted currencies: `BRL`, `USD`, `EUR`, `GBP`, `CAD`, `MXN`.

Unknown fields are rejected. Persisted events are classified as `OBSERVED` only when an actual record is written. Empty queries must use the platform's insufficient-data semantics rather than inventing observed values.

## Idempotency

Write requests support the `Idempotency-Key` header. The same key with the same request body must replay the original result without creating a duplicate. Reusing the same key with a different body returns `409 CONFLICT`.

## Rate limiting

Rate limiting is evaluated per API key. A rejected request returns `429` semantics with a `RATE_LIMITED` error and reset/retry information in response headers. Limits are not shared blindly across unrelated keys.

## Request security

Public requests enforce content type, request-size limits, schema validation, and configured browser-origin policy. Cross-origin browser requests are rejected unless the origin is explicitly allowed. Server-to-server requests without an `Origin` header remain eligible for API-key authentication.

## Resources

The V1 resource model covers:

- `events`
- `conversions`
- `revenue`
- `campaigns`
- `metrics`
- `creatives`
- `attribution`
- `products`
- `orders`

Read endpoints must return sanitized DTOs. Never expose internal database rows or secrets. In particular, order responses must never expose `checkout_idempotency_key`.

## Auditability

Every public request must be traceable by request ID and, where authenticated, project/API-key context. Audit records capture project, API key, request ID, HTTP method, resource, and status. Audit failures must remain observable and must not silently erase the primary request outcome.

## Evidence semantics

`OBSERVED` means the response is backed by persisted real records. `ESTIMATED` is reserved for explicitly calculated estimates. `DEMO` is reserved for demonstration data. When real records are unavailable, the API must report insufficient data rather than relabeling an empty result as observed.

## Operational contract

V1 changes are additive or explicitly versioned. Breaking changes require a new API version. Tests cover the canonical event contract, envelope, key lifecycle and hashing, scope enforcement, rate-limit boundaries, request security, and public-data/evidence invariants. CI is the release gate; no Stage 10 seal is valid while the required checks are failing.


## NINJA API v1 — C12

The internal/public contract is versioned under `/api/v1/*`. The canonical registry is `public.ninja_api_endpoint_registry` and the code registry is `src/services/ninja-api-route-map.ts`.

| Method | Endpoint | Status | Evidence |
|---|---|---|---|
| POST | /api/v1/events | live | OBSERVADO |
| GET | /api/v1/metrics | live | OBSERVADO |
| GET | /api/v1/orders | live | OBSERVADO |
| GET | /api/v1/campaigns | live | OBSERVADO |
| GET | /api/v1/attribution | live | OBSERVADO |

Mutating API actions use `Idempotency-Key` where applicable. Rate-limit responses expose standard headers. Endpoint behavior must not be represented as connected/provider-backed unless the underlying provider is actually configured.

## Webhooks

NINJA-managed webhook ingress is `POST /api/webhooks/:provider`. It requires an event id and HMAC-SHA256 signature. Accepted deliveries are persisted in `ninja_webhook_events` and queued through the central job queue. Existing payment webhooks continue to use their native provider signature verification and reconciliation pipeline.
