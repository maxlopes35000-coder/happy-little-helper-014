-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 08 — RLS (131 tabelas) e Políticas Públicas (269 políticas)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 8.1 Habilitação de Row Level Security em todas as 131 tabelas públicas
ALTER TABLE public.abandoned_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_reference_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_reference_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_test_creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads_control_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caixa_ninja ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_guardrails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cerebro_indice ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cerebro_trechos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_offer_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_renders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_scene_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverable_kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distribution_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.factory_image_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.factory_memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fila_publicacao_organica ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fx_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_demand_index ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.github_brain_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.github_brain_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ia_ferramentas_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_webhook_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_webhook_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.income_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.infra_estado ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.infra_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intelligence_engine_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_radar_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_radar_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_control_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_ai_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_ai_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_ai_governance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_api_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_api_idempotency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_autopilot_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_fraud_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ninja_security_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_plan_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operating_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_score_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organic_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_provider_setups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.physical_skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plugin_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_build_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_builds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_launches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_research_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_rights_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_viability_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_viability_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_custom_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_risk_ceilings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_test_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_page_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_page_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_page_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_page_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasonal_date_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasonal_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_search_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taste_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_seals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vigia_trava ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

-- 8.2 Políticas RLS no schema public (269) — criação idempotente, sem DROP POLICY
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'abandoned_carts' AND policyname = 'abandoned_carts_select'
  ) THEN
    CREATE POLICY abandoned_carts_select ON public.abandoned_carts AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_collections' AND policyname = 'ad_ref_collections_delete'
  ) THEN
    CREATE POLICY ad_ref_collections_delete ON public.ad_reference_collections AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_collections' AND policyname = 'ad_ref_collections_insert'
  ) THEN
    CREATE POLICY ad_ref_collections_insert ON public.ad_reference_collections AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_collections' AND policyname = 'ad_ref_collections_read'
  ) THEN
    CREATE POLICY ad_ref_collections_read ON public.ad_reference_collections AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_collections' AND policyname = 'ad_ref_collections_update'
  ) THEN
    CREATE POLICY ad_ref_collections_update ON public.ad_reference_collections AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_items' AND policyname = 'ad_ref_items_delete'
  ) THEN
    CREATE POLICY ad_ref_items_delete ON public.ad_reference_items AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_items' AND policyname = 'ad_ref_items_insert'
  ) THEN
    CREATE POLICY ad_ref_items_insert ON public.ad_reference_items AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_items' AND policyname = 'ad_ref_items_read'
  ) THEN
    CREATE POLICY ad_ref_items_read ON public.ad_reference_items AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_reference_items' AND policyname = 'ad_ref_items_update'
  ) THEN
    CREATE POLICY ad_ref_items_update ON public.ad_reference_items AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_test_creatives' AND policyname = 'atc_del'
  ) THEN
    CREATE POLICY atc_del ON public.ad_test_creatives AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_test_creatives' AND policyname = 'atc_ins'
  ) THEN
    CREATE POLICY atc_ins ON public.ad_test_creatives AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_write_project(project_id) AND (EXISTS ( SELECT 1
   FROM offer_plans p
  WHERE ((p.id = ad_test_creatives.plan_id) AND (p.project_id = ad_test_creatives.project_id))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_test_creatives' AND policyname = 'atc_read'
  ) THEN
    CREATE POLICY atc_read ON public.ad_test_creatives AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ad_test_creatives' AND policyname = 'atc_upd'
  ) THEN
    CREATE POLICY atc_upd ON public.ad_test_creatives AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ads_control_actions' AND policyname = 'ads_control_actions_project_access'
  ) THEN
    CREATE POLICY ads_control_actions_project_access ON public.ads_control_actions AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'affiliate_conversions' AND policyname = 'affiliate_conversions_select'
  ) THEN
    CREATE POLICY affiliate_conversions_select ON public.affiliate_conversions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'affiliate_partners' AND policyname = 'affiliate_partners_select'
  ) THEN
    CREATE POLICY affiliate_partners_select ON public.affiliate_partners AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'affiliate_partners' AND policyname = 'affiliate_partners_write'
  ) THEN
    CREATE POLICY affiliate_partners_write ON public.affiliate_partners AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'alerts' AND policyname = 'a_all'
  ) THEN
    CREATE POLICY a_all ON public.alerts AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'audit_events' AND policyname = 'audit_events_read'
  ) THEN
    CREATE POLICY audit_events_read ON public.audit_events AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_rules' AND policyname = 'automation_rules_delete'
  ) THEN
    CREATE POLICY automation_rules_delete ON public.automation_rules AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_rules' AND policyname = 'automation_rules_insert'
  ) THEN
    CREATE POLICY automation_rules_insert ON public.automation_rules AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_rules' AND policyname = 'automation_rules_read'
  ) THEN
    CREATE POLICY automation_rules_read ON public.automation_rules AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_rules' AND policyname = 'automation_rules_update'
  ) THEN
    CREATE POLICY automation_rules_update ON public.automation_rules AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_runs' AND policyname = 'automation_runs_read'
  ) THEN
    CREATE POLICY automation_runs_read ON public.automation_runs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'caixa_ninja' AND policyname = 'caixa_ninja_owner_read'
  ) THEN
    CREATE POLICY caixa_ninja_owner_read ON public.caixa_ninja AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaign_drafts' AND policyname = 'campaign_drafts_delete'
  ) THEN
    CREATE POLICY campaign_drafts_delete ON public.campaign_drafts AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaign_drafts' AND policyname = 'campaign_drafts_insert'
  ) THEN
    CREATE POLICY campaign_drafts_insert ON public.campaign_drafts AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaign_drafts' AND policyname = 'campaign_drafts_read'
  ) THEN
    CREATE POLICY campaign_drafts_read ON public.campaign_drafts AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaign_drafts' AND policyname = 'campaign_drafts_update'
  ) THEN
    CREATE POLICY campaign_drafts_update ON public.campaign_drafts AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaign_guardrails' AND policyname = 'campaign_guardrails_project_access'
  ) THEN
    CREATE POLICY campaign_guardrails_project_access ON public.campaign_guardrails AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'campaigns' AND policyname = 'c_all'
  ) THEN
    CREATE POLICY c_all ON public.campaigns AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cerebro_indice' AND policyname = 'cerebro_indice_owner_read'
  ) THEN
    CREATE POLICY cerebro_indice_owner_read ON public.cerebro_indice AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cerebro_trechos' AND policyname = 'cerebro_trechos_owner_read'
  ) THEN
    CREATE POLICY cerebro_trechos_owner_read ON public.cerebro_trechos AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'checkout_offer_steps' AND policyname = 'checkout_offer_steps_select'
  ) THEN
    CREATE POLICY checkout_offer_steps_select ON public.checkout_offer_steps AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'checkout_offer_steps' AND policyname = 'checkout_offer_steps_write'
  ) THEN
    CREATE POLICY checkout_offer_steps_write ON public.checkout_offer_steps AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'checkout_sessions' AND policyname = 'checkout_sessions_select'
  ) THEN
    CREATE POLICY checkout_sessions_select ON public.checkout_sessions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'commerce_audit_events' AND policyname = 'commerce_audit_events_select'
  ) THEN
    CREATE POLICY commerce_audit_events_select ON public.commerce_audit_events AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'commerce_settings' AND policyname = 'commerce_settings_select'
  ) THEN
    CREATE POLICY commerce_settings_select ON public.commerce_settings AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'commerce_settings' AND policyname = 'commerce_settings_write'
  ) THEN
    CREATE POLICY commerce_settings_write ON public.commerce_settings AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_assets' AND policyname = 'creator_assets_delete'
  ) THEN
    CREATE POLICY creator_assets_delete ON public.creator_assets AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_assets' AND policyname = 'creator_assets_insert'
  ) THEN
    CREATE POLICY creator_assets_insert ON public.creator_assets AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_assets' AND policyname = 'creator_assets_read'
  ) THEN
    CREATE POLICY creator_assets_read ON public.creator_assets AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_assets' AND policyname = 'creator_assets_update'
  ) THEN
    CREATE POLICY creator_assets_update ON public.creator_assets AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_projects' AND policyname = 'creator_projects_delete'
  ) THEN
    CREATE POLICY creator_projects_delete ON public.creator_projects AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_projects' AND policyname = 'creator_projects_insert'
  ) THEN
    CREATE POLICY creator_projects_insert ON public.creator_projects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_projects' AND policyname = 'creator_projects_read'
  ) THEN
    CREATE POLICY creator_projects_read ON public.creator_projects AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_projects' AND policyname = 'creator_projects_update'
  ) THEN
    CREATE POLICY creator_projects_update ON public.creator_projects AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_renders' AND policyname = 'creator_renders_members_can_access'
  ) THEN
    CREATE POLICY creator_renders_members_can_access ON public.creator_renders AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creator_scene_jobs' AND policyname = 'creator_scene_jobs_read'
  ) THEN
    CREATE POLICY creator_scene_jobs_read ON public.creator_scene_jobs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'crm_message_templates' AND policyname = 'crm_message_templates_delete'
  ) THEN
    CREATE POLICY crm_message_templates_delete ON public.crm_message_templates AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'crm_message_templates' AND policyname = 'crm_message_templates_insert'
  ) THEN
    CREATE POLICY crm_message_templates_insert ON public.crm_message_templates AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'crm_message_templates' AND policyname = 'crm_message_templates_read'
  ) THEN
    CREATE POLICY crm_message_templates_read ON public.crm_message_templates AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'crm_message_templates' AND policyname = 'crm_message_templates_update'
  ) THEN
    CREATE POLICY crm_message_templates_update ON public.crm_message_templates AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'custom_funnels' AND policyname = 'custom_funnels_delete'
  ) THEN
    CREATE POLICY custom_funnels_delete ON public.custom_funnels AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'custom_funnels' AND policyname = 'custom_funnels_insert'
  ) THEN
    CREATE POLICY custom_funnels_insert ON public.custom_funnels AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'custom_funnels' AND policyname = 'custom_funnels_read'
  ) THEN
    CREATE POLICY custom_funnels_read ON public.custom_funnels AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'custom_funnels' AND policyname = 'custom_funnels_update'
  ) THEN
    CREATE POLICY custom_funnels_update ON public.custom_funnels AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_interactions' AND policyname = 'customer_interactions_delete'
  ) THEN
    CREATE POLICY customer_interactions_delete ON public.customer_interactions AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_interactions' AND policyname = 'customer_interactions_insert'
  ) THEN
    CREATE POLICY customer_interactions_insert ON public.customer_interactions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_interactions' AND policyname = 'customer_interactions_read'
  ) THEN
    CREATE POLICY customer_interactions_read ON public.customer_interactions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_interactions' AND policyname = 'customer_interactions_update'
  ) THEN
    CREATE POLICY customer_interactions_update ON public.customer_interactions AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_memberships' AND policyname = 'customer_memberships_select'
  ) THEN
    CREATE POLICY customer_memberships_select ON public.customer_memberships AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customer_subscriptions' AND policyname = 'customer_subscriptions_select'
  ) THEN
    CREATE POLICY customer_subscriptions_select ON public.customer_subscriptions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customers' AND policyname = 'customers_delete'
  ) THEN
    CREATE POLICY customers_delete ON public.customers AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customers' AND policyname = 'customers_insert'
  ) THEN
    CREATE POLICY customers_insert ON public.customers AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customers' AND policyname = 'customers_read'
  ) THEN
    CREATE POLICY customers_read ON public.customers AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customers' AND policyname = 'customers_update'
  ) THEN
    CREATE POLICY customers_update ON public.customers AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'daily_metrics' AND policyname = 'dm_all'
  ) THEN
    CREATE POLICY dm_all ON public.daily_metrics AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'deliverable_kits' AND policyname = 'dk_ins'
  ) THEN
    CREATE POLICY dk_ins ON public.deliverable_kits AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_write_project(project_id) AND (EXISTS ( SELECT 1
   FROM offer_plans p
  WHERE ((p.id = deliverable_kits.plan_id) AND (p.project_id = deliverable_kits.project_id))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'deliverable_kits' AND policyname = 'dk_read'
  ) THEN
    CREATE POLICY dk_read ON public.deliverable_kits AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'deliverable_kits' AND policyname = 'dk_upd'
  ) THEN
    CREATE POLICY dk_upd ON public.deliverable_kits AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK ((can_write_project(project_id) AND (EXISTS ( SELECT 1
   FROM offer_plans p
  WHERE ((p.id = deliverable_kits.plan_id) AND (p.project_id = deliverable_kits.project_id))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'distribution_posts' AND policyname = 'distribution_posts_delete'
  ) THEN
    CREATE POLICY distribution_posts_delete ON public.distribution_posts AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'distribution_posts' AND policyname = 'distribution_posts_insert'
  ) THEN
    CREATE POLICY distribution_posts_insert ON public.distribution_posts AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'distribution_posts' AND policyname = 'distribution_posts_read'
  ) THEN
    CREATE POLICY distribution_posts_read ON public.distribution_posts AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'distribution_posts' AND policyname = 'distribution_posts_update'
  ) THEN
    CREATE POLICY distribution_posts_update ON public.distribution_posts AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiment_results' AND policyname = 'experiment_results_delete'
  ) THEN
    CREATE POLICY experiment_results_delete ON public.experiment_results AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiment_results' AND policyname = 'experiment_results_insert'
  ) THEN
    CREATE POLICY experiment_results_insert ON public.experiment_results AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiment_results' AND policyname = 'experiment_results_read'
  ) THEN
    CREATE POLICY experiment_results_read ON public.experiment_results AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiments' AND policyname = 'experiments_delete'
  ) THEN
    CREATE POLICY experiments_delete ON public.experiments AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiments' AND policyname = 'experiments_insert'
  ) THEN
    CREATE POLICY experiments_insert ON public.experiments AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiments' AND policyname = 'experiments_read'
  ) THEN
    CREATE POLICY experiments_read ON public.experiments AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'experiments' AND policyname = 'experiments_update'
  ) THEN
    CREATE POLICY experiments_update ON public.experiments AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factory_image_runs' AND policyname = 'fir_del'
  ) THEN
    CREATE POLICY fir_del ON public.factory_image_runs AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factory_image_runs' AND policyname = 'fir_ins'
  ) THEN
    CREATE POLICY fir_ins ON public.factory_image_runs AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_write_project(project_id) AND ((asset_id IS NULL) OR (EXISTS ( SELECT 1
   FROM creator_assets a
  WHERE ((a.id = factory_image_runs.asset_id) AND (a.project_id = factory_image_runs.project_id))))) AND ((brief_id IS NULL) OR (EXISTS ( SELECT 1
   FROM production_briefs b
  WHERE ((b.id = factory_image_runs.brief_id) AND (b.project_id = factory_image_runs.project_id)))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factory_image_runs' AND policyname = 'fir_read'
  ) THEN
    CREATE POLICY fir_read ON public.factory_image_runs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factory_memory_items' AND policyname = 'fmi_read'
  ) THEN
    CREATE POLICY fmi_read ON public.factory_memory_items AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factory_memory_items' AND policyname = 'fmi_write'
  ) THEN
    CREATE POLICY fmi_write ON public.factory_memory_items AS PERMISSIVE FOR ALL TO authenticated USING (can_write_project(project_id)) WITH CHECK ((can_write_project(project_id) AND ((product_id IS NULL) OR (EXISTS ( SELECT 1
   FROM products p
  WHERE ((p.id = factory_memory_items.product_id) AND (p.project_id = factory_memory_items.project_id)))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fila_publicacao_organica' AND policyname = 'organic publication project managers update'
  ) THEN
    CREATE POLICY "organic publication project managers update" ON public.fila_publicacao_organica AS PERMISSIVE FOR UPDATE TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fila_publicacao_organica' AND policyname = 'organic publication project members insert'
  ) THEN
    CREATE POLICY "organic publication project members insert" ON public.fila_publicacao_organica AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_access_project(project_id) AND (criado_por = auth.uid())));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fila_publicacao_organica' AND policyname = 'organic publication project members read'
  ) THEN
    CREATE POLICY "organic publication project members read" ON public.fila_publicacao_organica AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fx_rates' AND policyname = 'fx_rates_select'
  ) THEN
    CREATE POLICY fx_rates_select ON public.fx_rates AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fx_rates' AND policyname = 'fx_rates_write'
  ) THEN
    CREATE POLICY fx_rates_write ON public.fx_rates AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'geo_demand_index' AND policyname = 'geo_demand_member_read'
  ) THEN
    CREATE POLICY geo_demand_member_read ON public.geo_demand_index AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'github_brain_connections' AND policyname = 'github_brain_connections_owner_read'
  ) THEN
    CREATE POLICY github_brain_connections_owner_read ON public.github_brain_connections AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ia_ferramentas_log' AND policyname = 'ia_ferramentas_log_owner_read'
  ) THEN
    CREATE POLICY ia_ferramentas_log_owner_read ON public.ia_ferramentas_log AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'idea_batches' AND policyname = 'ib_ins'
  ) THEN
    CREATE POLICY ib_ins ON public.idea_batches AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'idea_batches' AND policyname = 'ib_read'
  ) THEN
    CREATE POLICY ib_read ON public.idea_batches AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'idea_feedback' AND policyname = 'if_ins'
  ) THEN
    CREATE POLICY if_ins ON public.idea_feedback AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND can_write_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'idea_feedback' AND policyname = 'if_read'
  ) THEN
    CREATE POLICY if_read ON public.idea_feedback AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'inbound_webhook_endpoints' AND policyname = 'inbound_webhook_endpoints_read'
  ) THEN
    CREATE POLICY inbound_webhook_endpoints_read ON public.inbound_webhook_endpoints AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'inbound_webhook_events' AND policyname = 'inbound_webhook_events_read'
  ) THEN
    CREATE POLICY inbound_webhook_events_read ON public.inbound_webhook_events AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'income_opportunities' AND policyname = 'income_delete'
  ) THEN
    CREATE POLICY income_delete ON public.income_opportunities AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'income_opportunities' AND policyname = 'income_insert'
  ) THEN
    CREATE POLICY income_insert ON public.income_opportunities AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'income_opportunities' AND policyname = 'income_read'
  ) THEN
    CREATE POLICY income_read ON public.income_opportunities AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'income_opportunities' AND policyname = 'income_update'
  ) THEN
    CREATE POLICY income_update ON public.income_opportunities AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'infra_estado' AND policyname = 'infra_estado_owner_read'
  ) THEN
    CREATE POLICY infra_estado_owner_read ON public.infra_estado AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'infra_eventos' AND policyname = 'infra_eventos_owner_read'
  ) THEN
    CREATE POLICY infra_eventos_owner_read ON public.infra_eventos AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'integration_audit_logs' AND policyname = 'integration audit project members read'
  ) THEN
    CREATE POLICY "integration audit project members read" ON public.integration_audit_logs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'integration_connections' AND policyname = 'integration connections project managers write'
  ) THEN
    CREATE POLICY "integration connections project managers write" ON public.integration_connections AS PERMISSIVE FOR ALL TO authenticated USING ((EXISTS ( SELECT 1
   FROM projects p
  WHERE ((p.id = integration_connections.project_id) AND has_org_role(p.organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role]))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM projects p
  WHERE ((p.id = integration_connections.project_id) AND has_org_role(p.organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role])))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'integration_connections' AND policyname = 'integration connections project members read'
  ) THEN
    CREATE POLICY "integration connections project members read" ON public.integration_connections AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'integrations' AND policyname = 'i_all'
  ) THEN
    CREATE POLICY i_all ON public.integrations AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_radar_observations' AND policyname = 'market_radar_observations_member_read'
  ) THEN
    CREATE POLICY market_radar_observations_member_read ON public.market_radar_observations AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM (market_radar_offers o
     JOIN organization_members om ON ((om.organization_id = o.organization_id)))
  WHERE ((o.id = market_radar_observations.offer_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_radar_offers' AND policyname = 'market_radar_offers_member_read'
  ) THEN
    CREATE POLICY market_radar_offers_member_read ON public.market_radar_offers AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = market_radar_offers.organization_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_radar_offers' AND policyname = 'market_radar_offers_member_update'
  ) THEN
    CREATE POLICY market_radar_offers_member_update ON public.market_radar_offers AS PERMISSIVE FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = market_radar_offers.organization_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_radar_offers' AND policyname = 'market_radar_offers_member_write'
  ) THEN
    CREATE POLICY market_radar_offers_member_write ON public.market_radar_offers AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = market_radar_offers.organization_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'market_signals' AND policyname = 'market_signals_member_read'
  ) THEN
    CREATE POLICY market_signals_member_read ON public.market_signals AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'media_action_logs' AND policyname = 'media_action_logs_member_read'
  ) THEN
    CREATE POLICY media_action_logs_member_read ON public.media_action_logs AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = media_action_logs.organization_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'media_control_rules' AND policyname = 'media_control_rules_member_read'
  ) THEN
    CREATE POLICY media_control_rules_member_read ON public.media_control_rules AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members om
  WHERE ((om.organization_id = media_control_rules.organization_id) AND (om.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_audit' AND policyname = 'c10_ai_audit_insert'
  ) THEN
    CREATE POLICY c10_ai_audit_insert ON public.ninja_ai_audit AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_access_project(project_id) AND ((user_id IS NULL) OR (user_id = auth.uid()))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_audit' AND policyname = 'c10_ai_audit_select'
  ) THEN
    CREATE POLICY c10_ai_audit_select ON public.ninja_ai_audit AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_chat_messages' AND policyname = 'ninja_ai_chat_delete_own'
  ) THEN
    CREATE POLICY ninja_ai_chat_delete_own ON public.ninja_ai_chat_messages AS PERMISSIVE FOR DELETE TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_chat_messages' AND policyname = 'ninja_ai_chat_insert_own'
  ) THEN
    CREATE POLICY ninja_ai_chat_insert_own ON public.ninja_ai_chat_messages AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_chat_messages' AND policyname = 'ninja_ai_chat_select_own'
  ) THEN
    CREATE POLICY ninja_ai_chat_select_own ON public.ninja_ai_chat_messages AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_governance' AND policyname = 'c10_governance_manage'
  ) THEN
    CREATE POLICY c10_governance_manage ON public.ninja_ai_governance AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM (projects p
     JOIN organization_members m ON ((m.organization_id = p.organization_id)))
  WHERE ((p.id = ninja_ai_governance.project_id) AND (m.user_id = auth.uid()) AND ((m.role)::text = ANY (ARRAY['Owner'::text, 'Admin'::text]))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_governance' AND policyname = 'c10_governance_select'
  ) THEN
    CREATE POLICY c10_governance_select ON public.ninja_ai_governance AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_governance' AND policyname = 'c10_governance_update'
  ) THEN
    CREATE POLICY c10_governance_update ON public.ninja_ai_governance AS PERMISSIVE FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM (projects p
     JOIN organization_members m ON ((m.organization_id = p.organization_id)))
  WHERE ((p.id = ninja_ai_governance.project_id) AND (m.user_id = auth.uid()) AND ((m.role)::text = ANY (ARRAY['Owner'::text, 'Admin'::text]))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_ai_usage' AND policyname = 'c10_usage_select'
  ) THEN
    CREATE POLICY c10_usage_select ON public.ninja_ai_usage AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_api_audit' AND policyname = 'ninja_api_audit_read'
  ) THEN
    CREATE POLICY ninja_api_audit_read ON public.ninja_api_audit AS PERMISSIVE FOR SELECT TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_api_keys' AND policyname = 'ninja_api_keys_insert'
  ) THEN
    CREATE POLICY ninja_api_keys_insert ON public.ninja_api_keys AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_api_keys' AND policyname = 'ninja_api_keys_read'
  ) THEN
    CREATE POLICY ninja_api_keys_read ON public.ninja_api_keys AS PERMISSIVE FOR SELECT TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_api_keys' AND policyname = 'ninja_api_keys_update'
  ) THEN
    CREATE POLICY ninja_api_keys_update ON public.ninja_api_keys AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_autopilot_audit' AND policyname = 'c10_autopilot_insert'
  ) THEN
    CREATE POLICY c10_autopilot_insert ON public.ninja_autopilot_audit AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_access_project(project_id) AND (authorized_by = auth.uid())));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_autopilot_audit' AND policyname = 'c10_autopilot_select'
  ) THEN
    CREATE POLICY c10_autopilot_select ON public.ninja_autopilot_audit AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_fraud_alerts' AND policyname = 'c13_fraud_select'
  ) THEN
    CREATE POLICY c13_fraud_select ON public.ninja_fraud_alerts AS PERMISSIVE FOR SELECT TO authenticated USING (((project_id IS NOT NULL) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ninja_security_audit' AND policyname = 'c13_audit_select'
  ) THEN
    CREATE POLICY c13_audit_select ON public.ninja_security_audit AS PERMISSIVE FOR SELECT TO authenticated USING (((actor_user_id = ( SELECT auth.uid() AS uid)) OR ((project_id IS NOT NULL) AND can_access_project(project_id))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notification_preferences' AND policyname = 'notification_preferences_delete'
  ) THEN
    CREATE POLICY notification_preferences_delete ON public.notification_preferences AS PERMISSIVE FOR DELETE TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notification_preferences' AND policyname = 'notification_preferences_insert'
  ) THEN
    CREATE POLICY notification_preferences_insert ON public.notification_preferences AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notification_preferences' AND policyname = 'notification_preferences_select'
  ) THEN
    CREATE POLICY notification_preferences_select ON public.notification_preferences AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notification_preferences' AND policyname = 'notification_preferences_update'
  ) THEN
    CREATE POLICY notification_preferences_update ON public.notification_preferences AS PERMISSIVE FOR UPDATE TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id))) WITH CHECK (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_ideas' AND policyname = 'oi_ins'
  ) THEN
    CREATE POLICY oi_ins ON public.offer_ideas AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_ideas' AND policyname = 'oi_read'
  ) THEN
    CREATE POLICY oi_read ON public.offer_ideas AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_ideas' AND policyname = 'oi_upd'
  ) THEN
    CREATE POLICY oi_upd ON public.offer_ideas AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_plan_versions' AND policyname = 'opv_ins'
  ) THEN
    CREATE POLICY opv_ins ON public.offer_plan_versions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_write_project(project_id) AND (EXISTS ( SELECT 1
   FROM offer_plans p
  WHERE ((p.id = offer_plan_versions.plan_id) AND (p.project_id = offer_plan_versions.project_id))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_plan_versions' AND policyname = 'opv_read'
  ) THEN
    CREATE POLICY opv_read ON public.offer_plan_versions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_plans' AND policyname = 'op_ins'
  ) THEN
    CREATE POLICY op_ins ON public.offer_plans AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_plans' AND policyname = 'op_read'
  ) THEN
    CREATE POLICY op_read ON public.offer_plans AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offer_plans' AND policyname = 'op_upd'
  ) THEN
    CREATE POLICY op_upd ON public.offer_plans AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offers' AND policyname = 'offers_select'
  ) THEN
    CREATE POLICY offers_select ON public.offers AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'offers' AND policyname = 'offers_write'
  ) THEN
    CREATE POLICY offers_write ON public.offers AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'onboarding_progress' AND policyname = 'own onboarding progress'
  ) THEN
    CREATE POLICY "own onboarding progress" ON public.onboarding_progress AS PERMISSIVE FOR ALL TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'operating_costs' AND policyname = 'operating_costs_delete'
  ) THEN
    CREATE POLICY operating_costs_delete ON public.operating_costs AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'operating_costs' AND policyname = 'operating_costs_insert'
  ) THEN
    CREATE POLICY operating_costs_insert ON public.operating_costs AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'operating_costs' AND policyname = 'operating_costs_read'
  ) THEN
    CREATE POLICY operating_costs_read ON public.operating_costs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'operating_costs' AND policyname = 'operating_costs_update'
  ) THEN
    CREATE POLICY operating_costs_update ON public.operating_costs AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'opportunity_score_weights' AND policyname = 'osw_admin_delete'
  ) THEN
    CREATE POLICY osw_admin_delete ON public.opportunity_score_weights AS PERMISSIVE FOR DELETE TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'opportunity_score_weights' AND policyname = 'osw_admin_insert'
  ) THEN
    CREATE POLICY osw_admin_insert ON public.opportunity_score_weights AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'opportunity_score_weights' AND policyname = 'osw_admin_update'
  ) THEN
    CREATE POLICY osw_admin_update ON public.opportunity_score_weights AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role])) WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'opportunity_score_weights' AND policyname = 'osw_member_read'
  ) THEN
    CREATE POLICY osw_member_read ON public.opportunity_score_weights AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'opportunity_scores' AND policyname = 'opportunity_scores_member_read'
  ) THEN
    CREATE POLICY opportunity_scores_member_read ON public.opportunity_scores AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'o_all'
  ) THEN
    CREATE POLICY o_all ON public.orders AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organic_groups' AND policyname = 'organic_groups_delete'
  ) THEN
    CREATE POLICY organic_groups_delete ON public.organic_groups AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organic_groups' AND policyname = 'organic_groups_insert'
  ) THEN
    CREATE POLICY organic_groups_insert ON public.organic_groups AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organic_groups' AND policyname = 'organic_groups_read'
  ) THEN
    CREATE POLICY organic_groups_read ON public.organic_groups AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organic_groups' AND policyname = 'organic_groups_update'
  ) THEN
    CREATE POLICY organic_groups_update ON public.organic_groups AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'organization_invitations_insert'
  ) THEN
    CREATE POLICY organization_invitations_insert ON public.organization_invitations AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'organization_invitations_read'
  ) THEN
    CREATE POLICY organization_invitations_read ON public.organization_invitations AS PERMISSIVE FOR SELECT TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'organization_invitations_update'
  ) THEN
    CREATE POLICY organization_invitations_update ON public.organization_invitations AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role])) WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members' AND policyname = 'members manage'
  ) THEN
    CREATE POLICY "members manage" ON public.organization_members AS PERMISSIVE FOR ALL TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role])) WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members' AND policyname = 'members read'
  ) THEN
    CREATE POLICY "members read" ON public.organization_members AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations' AND policyname = 'org admin update'
  ) THEN
    CREATE POLICY "org admin update" ON public.organizations AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(id, ARRAY['Owner'::app_role, 'Admin'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations' AND policyname = 'org member read'
  ) THEN
    CREATE POLICY "org member read" ON public.organizations AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations' AND policyname = 'org owner delete'
  ) THEN
    CREATE POLICY "org owner delete" ON public.organizations AS PERMISSIVE FOR DELETE TO authenticated USING ((owner_id = auth.uid()));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations' AND policyname = 'org owner insert'
  ) THEN
    CREATE POLICY "org owner insert" ON public.organizations AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((owner_id = auth.uid()));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'payment_provider_setups' AND policyname = 'payment_provider_setups_insert'
  ) THEN
    CREATE POLICY payment_provider_setups_insert ON public.payment_provider_setups AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'payment_provider_setups' AND policyname = 'payment_provider_setups_select'
  ) THEN
    CREATE POLICY payment_provider_setups_select ON public.payment_provider_setups AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'payment_provider_setups' AND policyname = 'payment_provider_setups_update'
  ) THEN
    CREATE POLICY payment_provider_setups_update ON public.payment_provider_setups AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'physical_skus' AND policyname = 'physical_skus_insert'
  ) THEN
    CREATE POLICY physical_skus_insert ON public.physical_skus AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((private.can_manage_project(project_id) AND (stock_on_hand = 0)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'physical_skus' AND policyname = 'physical_skus_select'
  ) THEN
    CREATE POLICY physical_skus_select ON public.physical_skus AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'physical_skus' AND policyname = 'physical_skus_update'
  ) THEN
    CREATE POLICY physical_skus_update ON public.physical_skus AS PERMISSIVE FOR UPDATE TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'plugin_permissions' AND policyname = 'plugin_permissions_insert_manager'
  ) THEN
    CREATE POLICY plugin_permissions_insert_manager ON public.plugin_permissions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM organization_members m
  WHERE ((m.organization_id = plugin_permissions.organization_id) AND (m.user_id = auth.uid()) AND ((m.role)::text = ANY (ARRAY['Owner'::text, 'Admin'::text, 'Manager'::text]))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'plugin_permissions' AND policyname = 'plugin_permissions_select_member'
  ) THEN
    CREATE POLICY plugin_permissions_select_member ON public.plugin_permissions AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members m
  WHERE ((m.organization_id = plugin_permissions.organization_id) AND (m.user_id = auth.uid())))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'plugin_permissions' AND policyname = 'plugin_permissions_update_manager'
  ) THEN
    CREATE POLICY plugin_permissions_update_manager ON public.plugin_permissions AS PERMISSIVE FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM organization_members m
  WHERE ((m.organization_id = plugin_permissions.organization_id) AND (m.user_id = auth.uid()) AND ((m.role)::text = ANY (ARRAY['Owner'::text, 'Admin'::text, 'Manager'::text])))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM organization_members m
  WHERE ((m.organization_id = plugin_permissions.organization_id) AND (m.user_id = auth.uid()) AND ((m.role)::text = ANY (ARRAY['Owner'::text, 'Admin'::text, 'Manager'::text]))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_analyses' AND policyname = 'product_analyses_read'
  ) THEN
    CREATE POLICY product_analyses_read ON public.product_analyses AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_build_versions' AND policyname = 'product_build_versions_insert'
  ) THEN
    CREATE POLICY product_build_versions_insert ON public.product_build_versions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_build_versions' AND policyname = 'product_build_versions_read'
  ) THEN
    CREATE POLICY product_build_versions_read ON public.product_build_versions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_builds' AND policyname = 'product_builds_delete'
  ) THEN
    CREATE POLICY product_builds_delete ON public.product_builds AS PERMISSIVE FOR DELETE TO authenticated USING ((can_write_project(project_id) AND (status <> 'publicado'::text)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_builds' AND policyname = 'product_builds_insert'
  ) THEN
    CREATE POLICY product_builds_insert ON public.product_builds AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_builds' AND policyname = 'product_builds_read'
  ) THEN
    CREATE POLICY product_builds_read ON public.product_builds AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_builds' AND policyname = 'product_builds_update'
  ) THEN
    CREATE POLICY product_builds_update ON public.product_builds AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_candidates' AND policyname = 'product_candidates_delete'
  ) THEN
    CREATE POLICY product_candidates_delete ON public.product_candidates AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_candidates' AND policyname = 'product_candidates_insert'
  ) THEN
    CREATE POLICY product_candidates_insert ON public.product_candidates AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_candidates' AND policyname = 'product_candidates_read'
  ) THEN
    CREATE POLICY product_candidates_read ON public.product_candidates AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_candidates' AND policyname = 'product_candidates_update'
  ) THEN
    CREATE POLICY product_candidates_update ON public.product_candidates AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_launches' AND policyname = 'product_launches_delete'
  ) THEN
    CREATE POLICY product_launches_delete ON public.product_launches AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_launches' AND policyname = 'product_launches_insert'
  ) THEN
    CREATE POLICY product_launches_insert ON public.product_launches AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_launches' AND policyname = 'product_launches_read'
  ) THEN
    CREATE POLICY product_launches_read ON public.product_launches AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_launches' AND policyname = 'product_launches_update'
  ) THEN
    CREATE POLICY product_launches_update ON public.product_launches AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_research_jobs' AND policyname = 'product_research_jobs_read'
  ) THEN
    CREATE POLICY product_research_jobs_read ON public.product_research_jobs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_rights_evidence' AND policyname = 'product_rights_delete'
  ) THEN
    CREATE POLICY product_rights_delete ON public.product_rights_evidence AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_rights_evidence' AND policyname = 'product_rights_insert'
  ) THEN
    CREATE POLICY product_rights_insert ON public.product_rights_evidence AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_rights_evidence' AND policyname = 'product_rights_read'
  ) THEN
    CREATE POLICY product_rights_read ON public.product_rights_evidence AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_rights_evidence' AND policyname = 'product_rights_update'
  ) THEN
    CREATE POLICY product_rights_update ON public.product_rights_evidence AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_viability_assessments' AND policyname = 'viability_delete'
  ) THEN
    CREATE POLICY viability_delete ON public.product_viability_assessments AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_viability_assessments' AND policyname = 'viability_insert'
  ) THEN
    CREATE POLICY viability_insert ON public.product_viability_assessments AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_viability_assessments' AND policyname = 'viability_read'
  ) THEN
    CREATE POLICY viability_read ON public.product_viability_assessments AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_viability_assessments' AND policyname = 'viability_update'
  ) THEN
    CREATE POLICY viability_update ON public.product_viability_assessments AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_viability_history' AND policyname = 'viability_history_read'
  ) THEN
    CREATE POLICY viability_history_read ON public.product_viability_history AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'production_briefs' AND policyname = 'pb_read'
  ) THEN
    CREATE POLICY pb_read ON public.production_briefs AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'production_briefs' AND policyname = 'pb_write'
  ) THEN
    CREATE POLICY pb_write ON public.production_briefs AS PERMISSIVE FOR ALL TO authenticated USING (can_write_project(project_id)) WITH CHECK ((can_write_project(project_id) AND ((product_id IS NULL) OR (EXISTS ( SELECT 1
   FROM products p
  WHERE ((p.id = production_briefs.product_id) AND (p.project_id = production_briefs.project_id)))))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'products' AND policyname = 'p_all'
  ) THEN
    CREATE POLICY p_all ON public.products AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'own profile insert'
  ) THEN
    CREATE POLICY "own profile insert" ON public.profiles AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'own profile select'
  ) THEN
    CREATE POLICY "own profile select" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'own profile update'
  ) THEN
    CREATE POLICY "own profile update" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'project manage'
  ) THEN
    CREATE POLICY "project manage" ON public.projects AS PERMISSIVE FOR ALL TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role])) WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'project read'
  ) THEN
    CREATE POLICY "project read" ON public.projects AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_collections' AND policyname = 'radar_collections_read'
  ) THEN
    CREATE POLICY radar_collections_read ON public.radar_collections AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_countries' AND policyname = 'radar_countries_read'
  ) THEN
    CREATE POLICY radar_countries_read ON public.radar_countries AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_custom_dates' AND policyname = 'custom_dates_delete'
  ) THEN
    CREATE POLICY custom_dates_delete ON public.radar_custom_dates AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_custom_dates' AND policyname = 'custom_dates_insert'
  ) THEN
    CREATE POLICY custom_dates_insert ON public.radar_custom_dates AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_custom_dates' AND policyname = 'custom_dates_read'
  ) THEN
    CREATE POLICY custom_dates_read ON public.radar_custom_dates AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_custom_dates' AND policyname = 'custom_dates_update'
  ) THEN
    CREATE POLICY custom_dates_update ON public.radar_custom_dates AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_dates' AND policyname = 'radar_dates_read'
  ) THEN
    CREATE POLICY radar_dates_read ON public.radar_dates AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_products' AND policyname = 'delete products'
  ) THEN
    CREATE POLICY "delete products" ON public.radar_products AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_products' AND policyname = 'insert products'
  ) THEN
    CREATE POLICY "insert products" ON public.radar_products AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((can_write_project(project_id) AND (origin = 'MANUAL'::text)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_products' AND policyname = 'read products'
  ) THEN
    CREATE POLICY "read products" ON public.radar_products AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_products' AND policyname = 'update products'
  ) THEN
    CREATE POLICY "update products" ON public.radar_products AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK ((can_write_project(project_id) AND (origin = 'MANUAL'::text)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_risk_ceilings' AND policyname = 'risk_ceiling_delete'
  ) THEN
    CREATE POLICY risk_ceiling_delete ON public.radar_risk_ceilings AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_risk_ceilings' AND policyname = 'risk_ceiling_insert'
  ) THEN
    CREATE POLICY risk_ceiling_insert ON public.radar_risk_ceilings AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_risk_ceilings' AND policyname = 'risk_ceiling_read'
  ) THEN
    CREATE POLICY risk_ceiling_read ON public.radar_risk_ceilings AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_risk_ceilings' AND policyname = 'risk_ceiling_update'
  ) THEN
    CREATE POLICY risk_ceiling_update ON public.radar_risk_ceilings AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_signals' AND policyname = 'radar_signals_read'
  ) THEN
    CREATE POLICY radar_signals_read ON public.radar_signals AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_sources' AND policyname = 'radar_sources_read'
  ) THEN
    CREATE POLICY radar_sources_read ON public.radar_sources AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_test_plans' AND policyname = 'test_plan_delete'
  ) THEN
    CREATE POLICY test_plan_delete ON public.radar_test_plans AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_test_plans' AND policyname = 'test_plan_insert'
  ) THEN
    CREATE POLICY test_plan_insert ON public.radar_test_plans AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_test_plans' AND policyname = 'test_plan_read'
  ) THEN
    CREATE POLICY test_plan_read ON public.radar_test_plans AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_test_plans' AND policyname = 'test_plan_update'
  ) THEN
    CREATE POLICY test_plan_update ON public.radar_test_plans AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_translations' AND policyname = 'insert translations'
  ) THEN
    CREATE POLICY "insert translations" ON public.radar_translations AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'radar_translations' AND policyname = 'read translations'
  ) THEN
    CREATE POLICY "read translations" ON public.radar_translations AS PERMISSIVE FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sales_page_events' AND policyname = 'sales_page_events_read'
  ) THEN
    CREATE POLICY sales_page_events_read ON public.sales_page_events AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sales_page_operations' AND policyname = 'sales_operations_read'
  ) THEN
    CREATE POLICY sales_operations_read ON public.sales_page_operations AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) AND can_access_project(project_id)));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sales_page_publications' AND policyname = 'sales_public_read'
  ) THEN
    CREATE POLICY sales_public_read ON public.sales_page_publications AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sales_page_versions' AND policyname = 'sales_versions_read'
  ) THEN
    CREATE POLICY sales_versions_read ON public.sales_page_versions AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seasonal_date_overrides' AND policyname = 'sdo_read'
  ) THEN
    CREATE POLICY sdo_read ON public.seasonal_date_overrides AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seasonal_date_overrides' AND policyname = 'sdo_write'
  ) THEN
    CREATE POLICY sdo_write ON public.seasonal_date_overrides AS PERMISSIVE FOR ALL TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seasonal_dates' AND policyname = 'sd_read'
  ) THEN
    CREATE POLICY sd_read ON public.seasonal_dates AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seasonal_dates' AND policyname = 'sd_write'
  ) THEN
    CREATE POLICY sd_write ON public.seasonal_dates AS PERMISSIVE FOR ALL TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seo_pages' AND policyname = 'seo_pages_delete'
  ) THEN
    CREATE POLICY seo_pages_delete ON public.seo_pages AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seo_pages' AND policyname = 'seo_pages_insert'
  ) THEN
    CREATE POLICY seo_pages_insert ON public.seo_pages AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seo_pages' AND policyname = 'seo_pages_read'
  ) THEN
    CREATE POLICY seo_pages_read ON public.seo_pages AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'seo_pages' AND policyname = 'seo_pages_update'
  ) THEN
    CREATE POLICY seo_pages_update ON public.seo_pages AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'shipping_rules' AND policyname = 'shipping_rules_select'
  ) THEN
    CREATE POLICY shipping_rules_select ON public.shipping_rules AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'shipping_rules' AND policyname = 'shipping_rules_write'
  ) THEN
    CREATE POLICY shipping_rules_write ON public.shipping_rules AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'site_search_snapshots' AND policyname = 'site_search_snapshots_read'
  ) THEN
    CREATE POLICY site_search_snapshots_read ON public.site_search_snapshots AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sites' AND policyname = 'sites_delete'
  ) THEN
    CREATE POLICY sites_delete ON public.sites AS PERMISSIVE FOR DELETE TO authenticated USING (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sites' AND policyname = 'sites_insert'
  ) THEN
    CREATE POLICY sites_insert ON public.sites AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sites' AND policyname = 'sites_read'
  ) THEN
    CREATE POLICY sites_read ON public.sites AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'sites' AND policyname = 'sites_update'
  ) THEN
    CREATE POLICY sites_update ON public.sites AS PERMISSIVE FOR UPDATE TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'stock_movements' AND policyname = 'stock_movements_select'
  ) THEN
    CREATE POLICY stock_movements_select ON public.stock_movements AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'taste_settings' AND policyname = 'ts_read'
  ) THEN
    CREATE POLICY ts_read ON public.taste_settings AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'taste_settings' AND policyname = 'ts_write'
  ) THEN
    CREATE POLICY ts_write ON public.taste_settings AS PERMISSIVE FOR ALL TO authenticated USING (can_write_project(project_id)) WITH CHECK (can_write_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tax_rules' AND policyname = 'tax_rules_select'
  ) THEN
    CREATE POLICY tax_rules_select ON public.tax_rules AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tax_rules' AND policyname = 'tax_rules_write'
  ) THEN
    CREATE POLICY tax_rules_write ON public.tax_rules AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tracking_events' AND policyname = 'te_all'
  ) THEN
    CREATE POLICY te_all ON public.tracking_events AS PERMISSIVE FOR ALL TO authenticated USING (can_access_project(project_id)) WITH CHECK (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trust_policies' AND policyname = 'trust_policies_select'
  ) THEN
    CREATE POLICY trust_policies_select ON public.trust_policies AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trust_policies' AND policyname = 'trust_policies_write'
  ) THEN
    CREATE POLICY trust_policies_write ON public.trust_policies AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trust_seals' AND policyname = 'trust_seals_select'
  ) THEN
    CREATE POLICY trust_seals_select ON public.trust_seals AS PERMISSIVE FOR SELECT TO authenticated USING (can_access_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trust_seals' AND policyname = 'trust_seals_write'
  ) THEN
    CREATE POLICY trust_seals_write ON public.trust_seals AS PERMISSIVE FOR ALL TO authenticated USING (private.can_manage_project(project_id)) WITH CHECK (private.can_manage_project(project_id));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspaces' AND policyname = 'ws manage'
  ) THEN
    CREATE POLICY "ws manage" ON public.workspaces AS PERMISSIVE FOR ALL TO authenticated USING (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role])) WITH CHECK (has_org_role(organization_id, ARRAY['Owner'::app_role, 'Admin'::app_role, 'Manager'::app_role]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspaces' AND policyname = 'ws read'
  ) THEN
    CREATE POLICY "ws read" ON public.workspaces AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id));
  END IF;
END $$;
