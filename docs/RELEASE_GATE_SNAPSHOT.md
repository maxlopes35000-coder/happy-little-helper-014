# NINJA PROMAX — Release Gate Snapshot

Updated: 2026-09-26

## Verified in repository
- TypeScript typecheck script exists: `npm run typecheck`.
- Production build script exists: `npm run build`.
- Lint script exists: `npm run lint`.
- CRM leads have project-scoped persistence and RLS.
- Lead creation captures first-party visitor/session and UTM context when available.
- Automation workflows/executions have project-scoped persistence and RLS.
- Automation execution records have workflow/event idempotency at database level.
- Alert rules are implemented and tested as deterministic evaluators.
- Persistent Alert Center route exists.
- AI provider gateway fails closed when no LLM provider is configured.
- Payment provider contract exists without claiming a connected provider.
- Integration UI explicitly reports providers as not connected until verified.
- Public API has explicit products:read scope.
- Live metrics query observed orders, campaigns, tracking events and products.

## Not yet verified / still open
- CI execution of typecheck, tests, lint and production build.
- Vercel production status.
- Real Meta/Google OAuth credentials and campaign synchronization.
- Real payment sandbox/production credentials and webhook verification.
- LLM provider credentials and an approved production AI adapter.
- Three.js/R3F geographic globe requirement.
- Full automation action executor for external consequential actions.
- Automatic alert evaluation/persistence from scheduled live metrics.
- Legal documents require legal review before commercial publication.
- Full mobile/accessibility/security/performance release audit.
