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

Every API key belongs to exactly one project. A request may include `?projectId=...`; when present it must match the key's project. When omitted, the key's project is used automatically.

## Event ingestion

`POST /api/v1/events` accepts the canonical NINJA TRACK vocabulary: `page_view`, `landing_view`, `button_click`, `lead`, `checkout_start`, `purchase`, `refund`, `subscription`, `download`, `login`, `lesson_started`, `lesson_completed`, `custom_event`.

Required identity at the ingestion boundary: `projectId`, `eventId`, `visitorId`, `sessionId`, `eventName`, `occurredAt`.

Money is integer cents and supported currencies are BRL, USD, EUR, GBP, CAD and MXN. UTM values are bounded to 512 characters.

## Idempotency

Mutating requests may send `Idempotency-Key`. The key is stored per project together with a SHA-256 request hash. Reusing the key with the same body replays the original response; reusing it with a different body returns `409 CONFLICT`.

## Response envelope

Success:

```json
{
  "data": {},
  "requestId": "..."
}
```

Errors use stable codes such as `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `RATE_LIMITED`, `NOT_IMPLEMENTED` and `INTERNAL_ERROR`.

## Production gates still open

- API key management UI and rotation UX
- distributed rate limiting / abuse controls
- audit trail for API actions
- production database migration verification
- provider and critical E2E tests
- Creative Library persistence/API
