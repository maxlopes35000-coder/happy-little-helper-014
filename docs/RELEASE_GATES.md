# NINJA PROMAX — Release Gates

A module is **100%** only when its real workflow is implemented, tenant-safe, tested, and observable. UI/scaffolding alone does not qualify.

## Final gates

1. Build passes.
2. TypeScript passes.
3. Unit tests pass.
4. Lint passes.
5. Database migrations are applied and verified.
6. Authentication, authorization and tenant isolation are verified.
7. Provider integrations are tested against their official sandbox/test APIs where available.
8. Webhooks are signature-verified and idempotent.
9. Real-vs-demo data labeling is preserved.
10. Production E2E flows pass for critical paths.
11. Secrets remain server-side and rotation/revocation paths exist.
12. Observability, errors and rollback/versioning are in place.

A gate that cannot be executed because credentials, provider access, deployment or environment configuration is missing remains **blocked**, not green.
