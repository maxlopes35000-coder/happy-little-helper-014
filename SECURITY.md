# NINJA PROMAX Security

Security is a release requirement, not a UI feature. The platform uses defense in depth across identity, tenant isolation, authorization, input validation, secret handling, browser protections, persistence, integrations, observability and recovery.

## Identity and sessions

- Authentication is handled server-side; frontend code must never contain service-role credentials or provider secrets.
- Sessions must be revocable and invalidated on logout or security-sensitive account changes.
- MFA-ready flows must not weaken the primary authentication boundary.
- Authentication failures use safe, non-enumerating messages.

## Tenant isolation and authorization

The security boundary is `User -> Organization -> Workspace -> Project`. Every protected read/write must resolve the authenticated principal and authorize access to the requested tenant resource before returning or mutating data.

- Never trust client-supplied organization, workspace or project identifiers.
- Server-side authorization is mandatory even when the UI hides a resource.
- API keys are project-scoped and scope-scoped.
- Cross-project and cross-tenant access must fail closed.
- AI and integrations inherit the same tenant and permission boundaries.

## Secrets and credentials

- Never store passwords, full payment-card data, provider secrets, service-role keys or full API keys in frontend code, URLs, analytics payloads, or logs.
- API credentials use a hashed/encrypted representation appropriate to the credential type.
- Public API keys use a non-secret prefix for identification and a cryptographic digest for lookup.
- Errors must not echo credentials, authorization headers, tokens, SQL details, or provider secrets.

## Input and browser security

All public/server boundaries validate input against explicit schemas and reject unknown fields where the contract requires strictness.

- Enforce request-size limits before expensive parsing or persistence.
- Enforce content-type expectations on JSON APIs.
- Validate timestamps, identifiers, currencies, enum values and bounded strings.
- Reject unsafe or unapproved browser origins; server-to-server requests without `Origin` remain supported where permitted.
- Apply baseline response headers including `nosniff`, frame protection, referrer policy and a restrictive permissions policy.
- Keep OAuth/payment popup compatibility without removing the other protections.

## API security

Public API V1 requires project-scoped authentication, explicit scopes, lifecycle checks, rate limiting, idempotency for supported writes, request tracing, audit records and sanitized DTOs. See `API.md` and `docs/API_V1.md` for the contract.

## Data integrity

- Idempotent writes must not duplicate events or payments when retried.
- Conflicting reuse of an idempotency key must fail with `409 CONFLICT`.
- `OBSERVED` means a real persisted record exists; estimates and demonstration data are never relabeled as observed.
- Sensitive internal columns must never leak through public DTOs.

## Webhooks and integrations

Provider webhooks must verify authentic signatures using the raw request body before processing. Integration failures must be observable and must not become fabricated success data.

## Logging and auditability

Security-relevant actions should be traceable by request ID and actor/project context. Logs must be useful without becoming a secret-exfiltration channel. Audit failures must remain observable and must not silently erase the primary operation outcome.

## Production gate

A security item is not complete because a component or helper exists. The NINJA 100% rule requires integrated behavior, correct persistence, authorization/tenant isolation, error handling, observability, automated tests and E2E validation where external dependencies are involved. Unverifiable external dependencies remain explicitly blocked rather than being marked complete by assumption.
