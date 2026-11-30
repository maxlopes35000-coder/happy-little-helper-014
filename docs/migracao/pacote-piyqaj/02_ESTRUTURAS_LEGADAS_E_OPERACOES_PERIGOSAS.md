# 02 — Estruturas Legadas e Análise de Operações Potencialmente Perigosas

Auditoria estática realizada em 2026-11-30 sobre todos os arquivos SQL de migração no repositório:

- **68** migrações registradas em `drizzle/migrations/meta/_journal.json` (fonte oficial do schema atual da origem — 131 tabelas).

- **22** arquivos SQL soltos em `drizzle/migrations/` **fora** do `_journal.json` (numeração duplicada `0005`–`0022`).

- **23** arquivos SQL em `supabase/migrations/` (incluindo estruturas legadas incompatíveis com a origem atual).

> **Conclusão crítica:** NUNCA aplicar as pastas `drizzle/migrations/` ou `supabase/migrations/` de forma cega no destino. Use exclusivamente os scripts faseados e idempotentes de `docs/migracao/pacote-piyqaj/sql/`.

## 1. Estruturas Legadas Identificadas

### 1.1 Tabelas em `supabase/migrations/` ausentes na origem (19 tabelas legadas)

- `automation_executions`
- `automation_human_confirmations`
- `automation_workflows`
- `contact_interactions`
- `funnel_definitions`
- `funnel_entries`
- `leads`
- `ninja_action_idempotency`
- `ninja_api_endpoint_registry`
- `ninja_cache`
- `ninja_cleanup_runs`
- `ninja_host_domains`
- `ninja_job_attempts`
- `ninja_job_queue`
- `ninja_provider_rate_limits`
- `ninja_retention_policies`
- `ninja_webhook_events`
- `support_articles`
- `support_tickets`

### 1.2 Tabelas nos 22 SQL soltos em `drizzle/migrations/` ausentes na origem (5 tabelas)

- `attribution_results`
- `attribution_settings`
- `attribution_touchpoints`
- `campaign_provider_identities`
- `market_radar_settings`

### 1.3 Arquivos SQL soltos em `drizzle/migrations/` (fora do `_journal.json`)

- `0005_ninja_tracking_attribution.sql` — tabelas: `attribution_results`, `attribution_settings`, `attribution_touchpoints`; operações: DELETE(1)
- `0006_ninja_public_api.sql` — tabelas: `ninja_api_idempotency`, `ninja_api_keys`; operações: nenhuma operação perigosa
- `0007_ninja_api_audit.sql` — tabelas: `ninja_api_audit`; operações: nenhuma operação perigosa
- `0008_campaign_provider_identity_map.sql` — tabelas: `campaign_provider_identities`; operações: DROP_POLICY(1)
- `0009_ninja_tracking_hardening.sql` — tabelas: alterações; operações: DROP_CONSTRAINT(3)
- `0010_ninja_checkout_integrity.sql` — tabelas: alterações; operações: DROP_INDEX(1), DROP_CONSTRAINT(3)
- `0012_ninja_attribution_runtime_integrity.sql` — tabelas: alterações; operações: DROP_CONSTRAINT(2), DELETE(1)
- `0013_ninja_offers_checkout.sql` — tabelas: `offers`; operações: nenhuma operação perigosa
- `0014_ninja_sales_payment_suite.sql` — tabelas: `abandoned_carts`, `affiliate_conversions`, `affiliate_partners`, `checkout_offer_steps`, `checkout_sessions`, `customer_memberships`, `customer_subscriptions`; operações: nenhuma operação perigosa
- `0015_ads_control_plane.sql` — tabelas: `ads_control_actions`, `campaign_guardrails`; operações: nenhuma operação perigosa
- `0016_ninja_integration_accounts.sql` — tabelas: `integration_connections`, `integration_oauth_states`; operações: nenhuma operação perigosa
- `0016_tiktok_campaign_identity.sql` — tabelas: alterações; operações: DROP_CONSTRAINT(1)
- `0017_integration_lifecycle_audit.sql` — tabelas: `integration_audit_logs`; operações: DROP_CONSTRAINT(1)
- `0018_media_control_guardrails.sql` — tabelas: `media_action_logs`, `media_control_rules`; operações: nenhuma operação perigosa
- `0019_organic_publication_queue.sql` — tabelas: `fila_publicacao_organica`; operações: nenhuma operação perigosa
- `0020_market_radar_trends.sql` — tabelas: `market_radar_observations`, `market_radar_offers`; operações: DROP_POLICY(2)
- `0021_c4_ad_library_saturation.sql` — tabelas: `market_radar_settings`; operações: DROP_POLICY(3)
- `0022_c6_plugin_permissions.sql` — tabelas: `plugin_permissions`; operações: nenhuma operação perigosa

## 2. Análise Detalhada das Operações Perigosas nas 68 Migrações do Journal

Nenhum dos 68 arquivos do `_journal.json` contém `DROP TABLE`, `DROP COLUMN` ou `TRUNCATE TABLE` de dados. As ocorrências encontradas são de manutenção de políticas, triggers, constraints, endurecimento de privilégios (`REVOKE`) ou `DELETE` dentro de corpos de função/trigger:

### `0002_payment_webhook_events.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 17: `revoke all on public.payment_webhook_events from authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0006_create_ninja_organization_rpc.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 47: `revoke all on function public.create_ninja_organization(text, text, text) from public;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0009_integration_lifecycle_audit.sql`
- **DROP_CONSTRAINT** (2 ocorrência(s)):
  - Linha 9: `drop constraint if exists integration_connections_sync_status_check;`
  - Linha 38: `drop constraint if exists integration_connections_status_check;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0013_c8_commerce_complete.sql`
- **DROP_POLICY** (2 ocorrência(s)):
  - Linha 291: `execute format('drop policy if exists %I on public.%I', t||'_select', t);`
  - Linha 296: `execute format('drop policy if exists %I on public.%I', t||'_write', t);`
- **REVOKE** (8 ocorrência(s)):
  - Linha 9: `revoke all on function private.can_manage_project(uuid) from public;`
  - Linha 281: `revoke insert, update, delete on public.orders, public.customer_memberships, public.customer_subscriptions,`
  - Linha 309: `revoke all on function private.commerce_audit(uuid,text,uuid,text,text,jsonb) from public;`
  - Linha 338: `revoke all on function public.commerce_adjust_stock(uuid,integer,text) from public, anon;`
  - Linha 377: `revoke all on function public.commerce_commit_order_stock(uuid) from public, anon, authenticated;`
  - Linha 378: `revoke all on function public.commerce_release_order_stock(uuid) from public, anon, authenticated;`
  - *(+2 ocorrências semelhantes)*
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0015_restrict_security_definer_execute.sql`
- **REVOKE** (5 ocorrência(s)):
  - Linha 2: `REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;`
  - Linha 3: `REVOKE EXECUTE ON FUNCTION public.create_ninja_organization(text, text, text) FROM PUBLIC, anon;`
  - Linha 5: `REVOKE EXECUTE ON FUNCTION public.can_access_project(uuid) FROM PUBLIC, anon;`
  - Linha 7: `REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM PUBLIC, anon;`
  - Linha 9: `REVOKE EXECUTE ON FUNCTION public.has_org_role(uuid, public.app_role[]) FROM PUBLIC, anon;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0016_ad_reference_collections.sql`
- **REVOKE** (3 ocorrência(s)):
  - Linha 16: `REVOKE ALL ON FUNCTION public.can_write_project(uuid) FROM PUBLIC, anon;`
  - Linha 70: `REVOKE ALL ON FUNCTION public.ad_reference_collections_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 71: `REVOKE ALL ON FUNCTION public.ad_reference_items_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0017_product_viability_assessments.sql`
- **REVOKE** (2 ocorrência(s)):
  - Linha 68: `REVOKE ALL ON FUNCTION public.product_viability_assessments_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 69: `REVOKE ALL ON FUNCTION public.product_viability_assessments_log() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0018_income_opportunities.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 59: `REVOKE ALL ON FUNCTION public.income_opportunities_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0019_operating_costs.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 39: `REVOKE ALL ON FUNCTION public.operating_costs_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0020_alerts_dedup_columns.sql`
- **DROP_INDEX** (1 ocorrência(s)):
  - Linha 10: `DROP INDEX IF EXISTS public.alerts_project_fingerprint_idx;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0024_radar_f4_f5_tabs_risk_ceiling_realtime.sql`
- **REVOKE** (3 ocorrência(s)):
  - Linha 27: `REVOKE ALL ON FUNCTION public.radar_risk_ceilings_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 83: `REVOKE ALL ON FUNCTION public.radar_test_plans_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 117: `REVOKE ALL ON FUNCTION public.radar_custom_dates_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0025_seo_pages_builder.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 39: `REVOKE ALL ON FUNCTION public.seo_pages_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0026_creator_video_editor.sql`
- **DROP_POLICY** (6 ocorrência(s)):
  - Linha 12: `DROP POLICY IF EXISTS creator_projects_members_can_access ON public.creator_projects;`
  - Linha 18: `DROP POLICY IF EXISTS creator_assets_members_can_access ON public.creator_assets;`
  - Linha 32: `DROP POLICY IF EXISTS creator_media_read ON storage.objects;`
  - Linha 33: `DROP POLICY IF EXISTS creator_media_insert ON storage.objects;`
  - Linha 34: `DROP POLICY IF EXISTS creator_media_update ON storage.objects;`
  - Linha 35: `DROP POLICY IF EXISTS creator_media_delete ON storage.objects;`
- **DROP_CONSTRAINT** (3 ocorrência(s)):
  - Linha 4: `ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_aspect_check;`
  - Linha 6: `ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_timeline_size;`
  - Linha 8: `ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_storage_path_scope;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0027_creator_image_editor_and_scenes.sql`
- **DROP_CONSTRAINT** (1 ocorrência(s)):
  - Linha 3: `ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_kind_check;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0028_creator_assets_product_link.sql`
- **DROP_TRIGGER** (1 ocorrência(s)):
  - Linha 15: `DROP TRIGGER IF EXISTS creator_assets_check_product ON public.creator_assets;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0029_creator_assets_usage_rights.sql`
- **DROP_CONSTRAINT** (2 ocorrência(s)):
  - Linha 4: `ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_usage_rights_check;`
  - Linha 6: `ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_rights_note_len;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0032_crm_contacts_and_interactions.sql`
- **DROP_POLICY** (1 ocorrência(s)):
  - Linha 74: `DROP POLICY IF EXISTS cu_all ON public.customers;`
- **DROP_TRIGGER** (1 ocorrência(s)):
  - Linha 68: `DROP TRIGGER IF EXISTS customers_fill ON public.customers;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0033_api_keys_invitations_audit.sql`
- **REVOKE** (2 ocorrência(s)):
  - Linha 141: `REVOKE ALL ON FUNCTION public.accept_organization_invitation(text) FROM PUBLIC, anon;`
  - Linha 157: `REVOKE ALL ON FUNCTION public.organization_member_directory(uuid) FROM PUBLIC, anon;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0034_automations_experiments_custom_funnels.sql`
- **REVOKE** (3 ocorrência(s)):
  - Linha 100: `REVOKE ALL ON FUNCTION public.automation_execute_action(uuid, text, text, uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;`
  - Linha 142: `REVOKE ALL ON FUNCTION public.automation_fire(uuid, text, uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;`
  - Linha 191: `REVOKE ALL ON FUNCTION public.decide_automation_run(uuid, boolean) FROM PUBLIC, anon;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0038_security_sessions_and_audit.sql`
- **DROP_POLICY** (2 ocorrência(s)):
  - Linha 20: `drop policy if exists c13_audit_select on public.ninja_security_audit;`
  - Linha 22: `drop policy if exists c13_fraud_select on public.ninja_fraud_alerts;`
- **DELETE** (1 ocorrência(s)):
  - Linha 31: `as $$ with d as (delete from auth.sessions where user_id=p_user_id and id=p_session_id returning 1) select exists(select 1 from d) $$;`
- **REVOKE** (2 ocorrência(s)):
  - Linha 32: `revoke all on function public.ninja_list_user_sessions(uuid) from public,anon,authenticated;`
  - Linha 33: `revoke all on function public.ninja_revoke_user_session(uuid,uuid) from public,anon,authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0041_restore_payment_provider_setups.sql`
- **DROP_POLICY** (3 ocorrência(s)):
  - Linha 22: `DROP POLICY IF EXISTS payment_provider_setups_select ON public.payment_provider_setups;`
  - Linha 23: `DROP POLICY IF EXISTS payment_provider_setups_insert ON public.payment_provider_setups;`
  - Linha 24: `DROP POLICY IF EXISTS payment_provider_setups_update ON public.payment_provider_setups;`
- **DROP_TRIGGER** (1 ocorrência(s)):
  - Linha 50: `DROP TRIGGER IF EXISTS payment_provider_setups_guard ON public.payment_provider_setups;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0043_inbound_webhooks_tighten_grants.sql`
- **TRUNCATE** (2 ocorrência(s)):
  - Linha 4: `revoke insert, update, delete, truncate on public.inbound_webhook_endpoints from authenticated;`
  - Linha 5: `revoke insert, update, delete, truncate on public.inbound_webhook_events from authenticated;`
- **REVOKE** (5 ocorrência(s)):
  - Linha 1: `revoke all on public.inbound_webhook_secrets from anon, authenticated;`
  - Linha 2: `revoke all on public.inbound_webhook_endpoints from anon;`
  - Linha 3: `revoke all on public.inbound_webhook_events from anon;`
  - Linha 4: `revoke insert, update, delete, truncate on public.inbound_webhook_endpoints from authenticated;`
  - Linha 5: `revoke insert, update, delete, truncate on public.inbound_webhook_events from authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0044_product_factory.sql`
- **REVOKE** (6 ocorrência(s)):
  - Linha 32: `REVOKE ALL ON FUNCTION public.product_server_only() FROM PUBLIC, anon, authenticated;`
  - Linha 107: `REVOKE ALL ON FUNCTION public.product_candidates_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 167: `REVOKE ALL ON FUNCTION public.product_rights_evidence_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 283: `REVOKE ALL ON FUNCTION public.product_builds_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 323: `REVOKE ALL ON FUNCTION public.product_build_versions_fill() FROM PUBLIC, anon, authenticated;`
  - Linha 367: `REVOKE ALL ON FUNCTION public.product_launches_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0047_radar_countries_iso_num.sql`
- **DROP_CONSTRAINT** (1 ocorrência(s)):
  - Linha 2: `ALTER TABLE public.radar_countries DROP CONSTRAINT IF EXISTS radar_countries_iso_num_format;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0049_elite_c2_c3_risk_caps_test_lab.sql`
- **DROP_CONSTRAINT** (1 ocorrência(s)):
  - Linha 19: `ALTER TABLE public.radar_test_plans DROP CONSTRAINT IF EXISTS radar_test_plans_status_check;`
- **REVOKE** (1 ocorrência(s)):
  - Linha 114: `REVOKE ALL ON FUNCTION public.radar_test_plans_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0050_elite_c2_cooling_uses_stored_time.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 92: `REVOKE ALL ON FUNCTION public.radar_test_plans_fill() FROM PUBLIC, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0052_inbound_webhooks_zypher.sql`
- **DROP_CONSTRAINT** (1 ocorrência(s)):
  - Linha 1: `ALTER TABLE public.inbound_webhook_endpoints DROP CONSTRAINT inbound_webhook_endpoints_provider_check;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0054_a9_infra_health.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 22: `revoke all on function public.infra_auditar_banco_catalogo() from public, anon, authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0056_promax_sales_pages.sql`
- **REVOKE** (4 ocorrência(s)):
  - Linha 19: `REVOKE ALL ON FUNCTION public.sales_page_scope() FROM PUBLIC,anon,authenticated;`
  - Linha 23: `REVOKE ALL ON FUNCTION public.sales_page_protect() FROM PUBLIC,anon,authenticated;`
  - Linha 26: `REVOKE ALL ON FUNCTION public.sales_page_claim(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;`
  - Linha 29: `REVOKE ALL ON FUNCTION public.sales_page_save(uuid,uuid,integer,uuid,text,jsonb,text) FROM PUBLIC,anon,authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0057_sales_publication_safety.sql`
- **DELETE** (1 ocorrência(s)):
  - Linha 7: `CREATE FUNCTION public.sales_page_remove_public() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN DELET`
- **REVOKE** (3 ocorrência(s)):
  - Linha 2: `REVOKE ALL ON FUNCTION public.sales_governance_owner() FROM PUBLIC,anon,authenticated;`
  - Linha 5: `REVOKE ALL ON FUNCTION public.sales_page_release(uuid,uuid,integer,boolean) FROM PUBLIC,anon,authenticated;`
  - Linha 8: `REVOKE ALL ON FUNCTION public.sales_page_remove_public() FROM PUBLIC,anon,authenticated;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

### `0060_a22_sales_page_tracking.sql`
- **REVOKE** (1 ocorrência(s)):
  - Linha 28: `REVOKE EXECUTE ON FUNCTION public.sales_page_track(text, text) FROM PUBLIC;`
- **Tratamento no pacote aditivo (`sql/`):** NÃO copiado de forma destrutiva. Políticas, triggers e constraints são criadas via blocos `IF NOT EXISTS`; privilégios `TRUNCATE` nunca são concedidos a `anon`/`authenticated`; nenhum `DROP POLICY`, `DROP TRIGGER`, `DROP CONSTRAINT` ou `DROP INDEX` existe nos scripts do pacote.

## 3. Operações Perigosas em `supabase/migrations/` (NÃO USAR)

Os 23 arquivos de `supabase/migrations/` contêm operações altamente destrutivas ou conflitantes (incluindo 21 `DROP POLICY` em `20261004235000_0029_c3_commerce_integrity.sql` e 5 `DELETE` em `20261005091000_c12_cleanup_security.sql`):

- `20260918193000_0020_ninja_core_runtime.sql`: REVOKE(1)
- `20260918193100_0021_ninja_core_rpc_acl.sql`: REVOKE(2)
- `20260921203000_harden_ninja_organization_rpc.sql`: DROP_POLICY(1), REVOKE(1)
- `20260926090000_0021_ninja_leads.sql`: DROP_POLICY(4), DROP_TRIGGER(1)
- `20261004100000_0028_c10_ai_governance.sql`: DROP_POLICY(4)
- `20261004235000_0029_c3_commerce_integrity.sql`: DROP_POLICY(21), REVOKE(2)
- `20261005013000_c8_server_only_commerce_rpcs.sql`: REVOKE(3)
- `20261005043000_c9_crm_paid_order_sync.sql`: DROP_TRIGGER(1)
- `20261005070000_c10_governance_audit_write_gate.sql`: DROP_POLICY(5), REVOKE(1)
- `20261005090000_c12_infrastructure_performance.sql`: REVOKE(4)
- `20261005091000_c12_cleanup_security.sql`: DROP_POLICY(1), DELETE(5), REVOKE(4)
- `20261005094000_c12_cache_host_domains.sql`: REVOKE(1)
- `20261005100000_c13_security_compliance.sql`: DROP_POLICY(3), DROP_TRIGGER(1), DELETE(1), REVOKE(5)