<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- MCP server lives in src/lib/mcp (OAuth via backend auth, tools query as the signed-in user so RLS applies) — keeps assistant access scoped per user.
- Radar external data: official-API collectors are pure (src/services/radar/collectors.ts, injected fetch) and run via src/lib/radar-collect.server.ts from the hourly /api/public/cron/radar-collect job in short cursor steps (the scheduler cancels long calls); rows are global public-market facts (radar_signals/radar_dates, upsert by natural_key) and the globe reads radar_globe_points + project offers through the pure src/services/radar/globe-points.ts — no point without a real row, demo never mixed.
- Market Radar scoring lives in src/services/global-intelligence (pure pipeline + engine.server.ts run by the hourly /api/public/cron/global-intelligence job); UI only reads precomputed opportunity_scores/geo_demand_index — keeps the globe cheap and scores auditable.
- AppShell overlays (menu button, bottom nav, drawers, modals) are direct children with Tailwind `fixed`; the shell's stacking rule in ninja-cyber-protocol.css must keep excluding `.fixed`, and the shell uses overflow-x-clip (not overflow-hidden) so sticky headers keep working.
- The service worker lives at public/sw.js (root scope) and PwaRuntime only registers it on the published site; preview/dev/iframes unregister it — a cached worker in the editor would serve stale code.
- src/config/navigation-registry.ts is the single module registry (sidebar, mobile menu, Ctrl+K search, /em-breve page); a tab points to a real route only when it has its own content and its tables exist, otherwise it is `soon` — keeps the menu honest (enforced by navigation-registry.test.ts).
- Shell preferences (display mode, effects level, sound, period) live in src/lib/shell-preferences.ts (localStorage + useSyncExternalStore, server snapshot = defaults) and are applied via `data-layout` on the shell and `data-ninja-effects` on <html> — avoids hydration mismatches.
- Ad Library references store only public Ad Library links + NINJA structural analysis (src/services/ad-library-reference.ts); Meta `ad_snapshot_url` embeds the server access token, so it must never be sent to the browser — legal/copyright and token safety.
- New project-scoped tables derive workspace_id/project_id in a BEFORE trigger and use can_access_project (read) / can_write_project (write, excludes Viewer) in RLS — clients never choose the tenant.
- Viability math (margin, ROI Gate, product checklist) lives only in src/services/ninja-viability.ts as pure functions; screens and saved rows recompute from stored inputs, and missing inputs are reported as excluded components, never as zero — keeps every number traceable.
- Income opportunity anti-fraud rules live in src/services/income-discovery.ts and are mirrored in the income_opportunities_fill trigger, which recomputes risk_level and refuses approval — the database is authoritative, keep both in sync.
- Profit math lives only in src/services/ninja-profit.ts (pure): only OBSERVED orders in the main currency count, operating_costs accrue per day (monthly/days-in-month), and anything not countable is returned as a warning — never converted or zero-filled.
- Affiliate commission status changes only through the commerce_promote_affiliate_commissions / commerce_mark_commission_paid database functions; src/services/affiliate-ledger.ts only summarizes (per currency, never converted) and validates input.
- Screen evidence (tables, tests, demo flag) lives in src/services/system-diagnostics.ts EVIDENCE, keyed by registry module/tab; every non-soon tab needs an entry and a failed read is "não verificado", never success (enforced by system-diagnostics.test.ts) — /diagnostico stays honest as the menu grows.
- Stripe sale notices land only at /api/public/webhooks/stripe: signature verified on the raw body first, event meaning decided by the pure src/services/stripe-webhook-events.ts, and an order turns paid only when amount and currency match exactly — the public URL must never trust unsigned or mismatched payments.
- Ninja AI calls go through server-only modules (src/lib/ai-gateway.server.ts, ninja-ai-chat.server.ts) and see only numbered facts built by pure services (ninja-ai-diagnosis.ts); diagnoses drop output citing no fact and skip the model when facts are insufficient, and the chat (/api/ninja-ai/chat) must cite fact ids for any project number, loads history from the database (never from the browser) and never acts — no number without a source.
- Ninja AI recommendations live in src/services/ninja-ai-recommendations.ts (pure rules); the apply server function rebuilds the list and runs only a card that is still recommended, checks can_write_project and writes ninja_ai_audit — the browser never chooses the action.
