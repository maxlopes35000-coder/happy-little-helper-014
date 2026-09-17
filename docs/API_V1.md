# NINJA API V1

Base path: `/api/v1`

Authentication: `Authorization: Bearer ninja_live_...`.

Keys are project-scoped and stored only as SHA-256 digests. The raw secret is returned once by the server-side key lifecycle service.

## Endpoint surface

| Endpoint | Method | Scope | Status |
|---|---|---|---|
| `/events` | POST | `events:write` | implemented |
| `/conversions` | POST | `events:write` | implemented through canonical event ingestion |
| `/metrics` | GET | `metrics:read` | implemented |
| `/revenue` | GET | `metrics:read` | implemented |
| `/campaigns` | GET | `campaigns:read` | implemented |
| `/orders` | GET | `orders:read` | implemented |
| `/products` | GET | `metrics:read` | implemented |
| `/attribution` | GET | `attribution:read` | implemented against persisted attribution results |
| `/creatives` | GET | `metrics:read` | reserved; returns `501 NOT_IMPLEMENTED` until Creative Library persistence is available |

## Project isolation

Every API key belongs to exactly one project. A request may include `?projectId=...`; when present it must match the key's project. When omitted, the key's project is used automatically. Event ingestion also requires the body `projectId` to match the key's project.

## Event ingestion

`POST /api/v1/events` accepts the canonical NINJA TRACK vocabulary: `page_view`, `landing_view`, `button_click`, `lead`, `checkout_start`, `purchase`, `refund`, `subscription`, `download`, `login`, `lesson_started`, `lesson_completed`, `custom_event`.

Required identity at the public boundary: `projectId`, `eventId`, `visitorId`, `sessionId`, `eventName`, `occurredAt`.

Money is integer cents. Supported currencies are BRL, USD, EUR, GBP, CAD and MXN. UTM values are bounded to 512 characters and unknown top-level event fields are rejected.

## Idempotency

Mutating requests may send `Idempotency-Key`. The key is stored per project together with a SHA-256 request hash. Reusing the key with the same body replays the original response; reusing it with a different body returns `409 CONFLICT`.

## Response envelope

Every success and error is traceable and versioned:

```json
{
  "data": {},
  "requestId": "...",
  "meta": {
    "requestId": "...",
    "version": "v1",
    "observedAt": "2026-09-17T12:00:00.000Z"
  }
}
```

Errors use stable codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `NOT_IMPLEMENTED` and `INTERNAL_ERROR`.

## Security controls

- API keys are server-generated, hashed with SHA-256, project-scoped, revocable and optionally expiring.
- Scope authorization fails closed before protected reads/writes.
- Request body size is bounded before JSON processing.
- Browser origins are explicitly allowlisted when an `Origin` header is present.
- Mutating requests support idempotency replay/conflict detection.
- API actions are audited with project, key, request ID, method, resource, status and timestamp.
- Rate limiting is enforced per API key with `429` responses and standard rate-limit headers.
- Service-role credentials are server-only and never returned by the API.
- Operational responses distinguish observed data from unavailable/non-implemented resources.

## Stage 10 acceptance

The Stage 10 CI gate covers the public contract, required event identity, currency/UTM boundaries, strict payload rejection, versioned response envelopes, API-key lifecycle/scope failures, key masking, rate-limit behavior, request-body limits and origin policy.

The production API surface remains deliberately explicit: `/creatives` returns `501 NOT_IMPLEMENTED` until Creative Library persistence is available rather than inventing data.

Deployment-dependent controls such as distributed rate limiting, production migration verification and provider E2E execution must be verified in the target environment before production release; they are not represented as simulated success by the application.
