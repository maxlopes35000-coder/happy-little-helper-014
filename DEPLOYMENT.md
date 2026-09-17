# Deployment

NINJA PROMAX follows a controlled pipeline: Development → Testing → Staging → Production.

## Infrastructure release gates
A production release is eligible only when the required evidence is present:

- Build passes
- TypeScript validation passes
- Unit/regression tests pass
- Lint passes
- Security regression gate passes
- E2E gate passes when external dependencies are available
- Database/API migrations reviewed
- No known blocking regression
- Rollback target is identified

A blocked external dependency is **blocked**, not green by assumption.

## Runtime health
Infrastructure health uses explicit states:

- `healthy`: all available checks pass
- `degraded`: a check is blocked or partially unavailable
- `down`: a check has failed
- `unknown`: no reliable evidence exists

Never display infrastructure as healthy from a mock, stale result, or an unexecuted check.

## Environments
Development, Testing, Staging and Production must remain isolated for credentials, databases, providers, domains, analytics and logs.

## Observability
Operational events should retain request/deployment identifiers, timestamps, environment and outcome without exposing secrets or payment credentials. Sensitive data must be redacted before logging.

## Rollback
Every production deployment must have a known rollback path. Failed releases remain failed until verified recovery evidence exists.

## Final rule
NINJA PROMAX is not marked 100% because a dashboard, workflow or deployment configuration exists. The release state must be supported by execution evidence.
