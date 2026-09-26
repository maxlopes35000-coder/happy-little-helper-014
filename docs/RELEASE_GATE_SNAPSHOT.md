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


## Rodada 2026-09-26 — runtime/commerce hardening

- Automation: removed fake zero UUID from execution registration; execution records now require a real persisted workflow id.
- Alerts: added rule/fingerprint/source/window metadata and a unique project+fingerprint guard; Alert Center can scan observed current metrics and persist deduplicated findings.
- Payments: added provider-availability resolution so routing can explicitly return `requires_connection` instead of implying an unverified provider is operational; verified fallback selection is supported.
- Release verification: latest GitHub commit `3973e4b75d3e49091d91b79b6d79e438227bf57a` currently has no reported status checks. A preceding commit `cedc62c3b1d6b9f99c72b53a914821199403367d` reported a Vercel failure, so production deployment remains unverified/blocked.


### Última rodada — Automation Runtime

- Added explicit `runNinjaAutomationActions()` adapter runtime with fail-closed behavior.
- Added runtime tests for missing adapters and successful adapter completion.
- Release evidence policy now explicitly requires latest CI/runtime/provider evidence; source-code presence alone cannot turn a gate green.
- Production readiness remains blocked until external evidence is available.
