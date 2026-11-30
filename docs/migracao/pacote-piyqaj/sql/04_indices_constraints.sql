-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 04 — Constraints (131 PK, 44 UNIQUE, 357 CHECK) e Índices
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 4.1 PRIMARY KEYS (131)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND contype = 'p') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_collections'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ad_reference_collections ADD CONSTRAINT ad_reference_collections_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ads_control_actions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ads_control_actions ADD CONSTRAINT ads_control_actions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND contype = 'p') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.alerts'::regclass AND contype = 'p') THEN
    ALTER TABLE public.alerts ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.audit_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.audit_events ADD CONSTRAINT audit_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND contype = 'p') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND contype = 'p') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND contype = 'p') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND contype = 'p') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaigns'::regclass AND contype = 'p') THEN
    ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_indice'::regclass AND contype = 'p') THEN
    ALTER TABLE public.cerebro_indice ADD CONSTRAINT cerebro_indice_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_trechos'::regclass AND contype = 'p') THEN
    ALTER TABLE public.cerebro_trechos ADD CONSTRAINT cerebro_trechos_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND contype = 'p') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_audit_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.commerce_audit_events ADD CONSTRAINT commerce_audit_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_settings'::regclass AND contype = 'p') THEN
    ALTER TABLE public.commerce_settings ADD CONSTRAINT commerce_settings_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND contype = 'p') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND contype = 'p') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_renders'::regclass AND contype = 'p') THEN
    ALTER TABLE public.creator_renders ADD CONSTRAINT creator_renders_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.custom_funnels'::regclass AND contype = 'p') THEN
    ALTER TABLE public.custom_funnels ADD CONSTRAINT custom_funnels_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_interactions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.customer_interactions ADD CONSTRAINT customer_interactions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND contype = 'p') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND contype = 'p') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.daily_metrics'::regclass AND contype = 'p') THEN
    ALTER TABLE public.daily_metrics ADD CONSTRAINT daily_metrics_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.deliverable_kits'::regclass AND contype = 'p') THEN
    ALTER TABLE public.deliverable_kits ADD CONSTRAINT deliverable_kits_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND contype = 'p') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND contype = 'p') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND contype = 'p') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND contype = 'p') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND contype = 'p') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.geo_demand_index'::regclass AND contype = 'p') THEN
    ALTER TABLE public.geo_demand_index ADD CONSTRAINT geo_demand_index_pkey PRIMARY KEY (country_code, offer_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_connections'::regclass AND contype = 'p') THEN
    ALTER TABLE public.github_brain_connections ADD CONSTRAINT github_brain_connections_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_secrets'::regclass AND contype = 'p') THEN
    ALTER TABLE public.github_brain_secrets ADD CONSTRAINT github_brain_secrets_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ia_ferramentas_log'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ia_ferramentas_log ADD CONSTRAINT ia_ferramentas_log_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_batches'::regclass AND contype = 'p') THEN
    ALTER TABLE public.idea_batches ADD CONSTRAINT idea_batches_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_feedback'::regclass AND contype = 'p') THEN
    ALTER TABLE public.idea_feedback ADD CONSTRAINT idea_feedback_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_endpoints'::regclass AND contype = 'p') THEN
    ALTER TABLE public.inbound_webhook_endpoints ADD CONSTRAINT inbound_webhook_endpoints_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.inbound_webhook_events ADD CONSTRAINT inbound_webhook_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_secrets'::regclass AND contype = 'p') THEN
    ALTER TABLE public.inbound_webhook_secrets ADD CONSTRAINT inbound_webhook_secrets_pkey PRIMARY KEY (endpoint_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND contype = 'p') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_estado'::regclass AND contype = 'p') THEN
    ALTER TABLE public.infra_estado ADD CONSTRAINT infra_estado_pkey PRIMARY KEY (project_id, provedor);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_eventos'::regclass AND contype = 'p') THEN
    ALTER TABLE public.infra_eventos ADD CONSTRAINT infra_eventos_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND contype = 'p') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_oauth_states'::regclass AND contype = 'p') THEN
    ALTER TABLE public.integration_oauth_states ADD CONSTRAINT integration_oauth_states_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integrations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.integrations ADD CONSTRAINT integrations_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.intelligence_engine_runs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.intelligence_engine_runs ADD CONSTRAINT intelligence_engine_runs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_observations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.market_radar_observations ADD CONSTRAINT market_radar_observations_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND contype = 'p') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND contype = 'p') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_action_logs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.media_action_logs ADD CONSTRAINT media_action_logs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_control_rules'::regclass AND contype = 'p') THEN
    ALTER TABLE public.media_control_rules ADD CONSTRAINT media_control_rules_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_audit'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_ai_audit ADD CONSTRAINT ninja_ai_audit_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_chat_messages'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_ai_chat_messages ADD CONSTRAINT ninja_ai_chat_messages_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_governance'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_ai_governance ADD CONSTRAINT ninja_ai_governance_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_usage'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_ai_usage ADD CONSTRAINT ninja_ai_usage_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_audit'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_api_audit ADD CONSTRAINT ninja_api_audit_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_idempotency'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_api_idempotency ADD CONSTRAINT ninja_api_idempotency_pkey PRIMARY KEY (project_id, idempotency_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_autopilot_audit'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_autopilot_audit ADD CONSTRAINT ninja_autopilot_audit_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_fraud_alerts'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_fraud_alerts ADD CONSTRAINT ninja_fraud_alerts_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_security_audit'::regclass AND contype = 'p') THEN
    ALTER TABLE public.ninja_security_audit ADD CONSTRAINT ninja_security_audit_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.notification_preferences'::regclass AND contype = 'p') THEN
    ALTER TABLE public.notification_preferences ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND contype = 'p') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plan_versions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.offer_plan_versions ADD CONSTRAINT offer_plan_versions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND contype = 'p') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND contype = 'p') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.onboarding_progress'::regclass AND contype = 'p') THEN
    ALTER TABLE public.onboarding_progress ADD CONSTRAINT onboarding_progress_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_score_weights'::regclass AND contype = 'p') THEN
    ALTER TABLE public.opportunity_score_weights ADD CONSTRAINT opportunity_score_weights_pkey PRIMARY KEY (organization_id, criterion);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND contype = 'p') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_pkey PRIMARY KEY (offer_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND contype = 'p') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND contype = 'p') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_invitations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.organization_invitations ADD CONSTRAINT organization_invitations_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_members'::regclass AND contype = 'p') THEN
    ALTER TABLE public.organization_members ADD CONSTRAINT organization_members_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organizations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.organizations ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND contype = 'p') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_webhook_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.payment_webhook_events ADD CONSTRAINT payment_webhook_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND contype = 'p') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.plugin_permissions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.plugin_permissions ADD CONSTRAINT plugin_permissions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_analyses'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_analyses ADD CONSTRAINT product_analyses_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_launches'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_launches ADD CONSTRAINT product_launches_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_history'::regclass AND contype = 'p') THEN
    ALTER TABLE public.product_viability_history ADD CONSTRAINT product_viability_history_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND contype = 'p') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.products'::regclass AND contype = 'p') THEN
    ALTER TABLE public.products ADD CONSTRAINT products_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass AND contype = 'p') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.projects'::regclass AND contype = 'p') THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_collections'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_collections ADD CONSTRAINT radar_collections_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_countries'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_countries ADD CONSTRAINT radar_countries_pkey PRIMARY KEY (iso2);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_custom_dates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_custom_dates ADD CONSTRAINT radar_custom_dates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_dates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_dates ADD CONSTRAINT radar_dates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_products'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_products ADD CONSTRAINT radar_products_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_translations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.radar_translations ADD CONSTRAINT radar_translations_pkey PRIMARY KEY (text_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.sales_page_events ADD CONSTRAINT sales_page_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_operations'::regclass AND contype = 'p') THEN
    ALTER TABLE public.sales_page_operations ADD CONSTRAINT sales_page_operations_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_publications'::regclass AND contype = 'p') THEN
    ALTER TABLE public.sales_page_publications ADD CONSTRAINT sales_page_publications_pkey PRIMARY KEY (slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_versions'::regclass AND contype = 'p') THEN
    ALTER TABLE public.sales_page_versions ADD CONSTRAINT sales_page_versions_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_date_overrides'::regclass AND contype = 'p') THEN
    ALTER TABLE public.seasonal_date_overrides ADD CONSTRAINT seasonal_date_overrides_pkey PRIMARY KEY (project_id, date_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND contype = 'p') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND contype = 'p') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND contype = 'p') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.site_search_snapshots'::regclass AND contype = 'p') THEN
    ALTER TABLE public.site_search_snapshots ADD CONSTRAINT site_search_snapshots_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sites'::regclass AND contype = 'p') THEN
    ALTER TABLE public.sites ADD CONSTRAINT sites_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND contype = 'p') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.taste_settings'::regclass AND contype = 'p') THEN
    ALTER TABLE public.taste_settings ADD CONSTRAINT taste_settings_pkey PRIMARY KEY (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND contype = 'p') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tracking_events'::regclass AND contype = 'p') THEN
    ALTER TABLE public.tracking_events ADD CONSTRAINT tracking_events_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND contype = 'p') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND contype = 'p') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.vigia_trava'::regclass AND contype = 'p') THEN
    ALTER TABLE public.vigia_trava ADD CONSTRAINT vigia_trava_pkey PRIMARY KEY (id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.workspaces'::regclass AND contype = 'p') THEN
    ALTER TABLE public.workspaces ADD CONSTRAINT workspaces_pkey PRIMARY KEY (id);
  END IF;
END $$;

-- 4.2 UNIQUE CONSTRAINTS (44)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_project_id_affiliate_id_order_id_key') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_project_id_affiliate_id_order_id_key UNIQUE (project_id, affiliate_id, order_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_project_id_code_key') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_project_id_code_key UNIQUE (project_id, code);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND conname = 'caixa_ninja_project_id_ref_key') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_project_id_ref_key UNIQUE (project_id, ref);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_project_id_campaign_id_key') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_project_id_campaign_id_key UNIQUE (project_id, campaign_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_trechos'::regclass AND conname = 'cerebro_trechos_project_id_path_chunk_no_key') THEN
    ALTER TABLE public.cerebro_trechos ADD CONSTRAINT cerebro_trechos_project_id_path_chunk_no_key UNIQUE (project_id, path, chunk_no);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_project_id_offer_id_step_type_step_ord_key') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_project_id_offer_id_step_type_step_ord_key UNIQUE (project_id, offer_id, step_type, step_order);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND conname = 'checkout_sessions_project_id_idempotency_key_key') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_project_id_idempotency_key_key UNIQUE (project_id, idempotency_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_project_id_customer_id_product_id_orde_key') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_project_id_customer_id_product_id_orde_key UNIQUE (project_id, customer_id, product_id, order_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_project_id_provider_provider_subscri_key') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_project_id_provider_provider_subscri_key UNIQUE (project_id, provider, provider_subscription_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.daily_metrics'::regclass AND conname = 'daily_metrics_campaign_id_channel_metric_date_key') THEN
    ALTER TABLE public.daily_metrics ADD CONSTRAINT daily_metrics_campaign_id_channel_metric_date_key UNIQUE (campaign_id, channel, metric_date);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.deliverable_kits'::regclass AND conname = 'deliverable_kits_plan_id_key') THEN
    ALTER TABLE public.deliverable_kits ADD CONSTRAINT deliverable_kits_plan_id_key UNIQUE (plan_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_events'::regclass AND conname = 'inbound_webhook_events_endpoint_id_event_key_key') THEN
    ALTER TABLE public.inbound_webhook_events ADD CONSTRAINT inbound_webhook_events_endpoint_id_event_key_key UNIQUE (endpoint_id, event_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_eventos'::regclass AND conname = 'infra_eventos_project_id_provedor_tipo_ref_externa_key') THEN
    ALTER TABLE public.infra_eventos ADD CONSTRAINT infra_eventos_project_id_provedor_tipo_ref_externa_key UNIQUE (project_id, provedor, tipo, ref_externa);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_project_id_provider_id_provider_acc_key') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_project_id_provider_id_provider_acc_key UNIQUE (project_id, provider_id, provider_account_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_oauth_states'::regclass AND conname = 'integration_oauth_states_state_hash_key') THEN
    ALTER TABLE public.integration_oauth_states ADD CONSTRAINT integration_oauth_states_state_hash_key UNIQUE (state_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integrations'::regclass AND conname = 'integrations_project_id_provider_key') THEN
    ALTER TABLE public.integrations ADD CONSTRAINT integrations_project_id_provider_key UNIQUE (project_id, provider);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_project_id_offer_key_key') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_project_id_offer_key_key UNIQUE (project_id, offer_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_offer_id_source_criterion_source_ref_key') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_offer_id_source_criterion_source_ref_key UNIQUE (offer_id, source, criterion, source_ref);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_chat_messages'::regclass AND conname = 'ninja_ai_chat_messages_project_id_user_id_message_id_key') THEN
    ALTER TABLE public.ninja_ai_chat_messages ADD CONSTRAINT ninja_ai_chat_messages_project_id_user_id_message_id_key UNIQUE (project_id, user_id, message_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_governance'::regclass AND conname = 'ninja_ai_governance_project_id_key') THEN
    ALTER TABLE public.ninja_ai_governance ADD CONSTRAINT ninja_ai_governance_project_id_key UNIQUE (project_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_usage'::regclass AND conname = 'ninja_ai_usage_project_id_provider_period_start_period_end_key') THEN
    ALTER TABLE public.ninja_ai_usage ADD CONSTRAINT ninja_ai_usage_project_id_provider_period_start_period_end_key UNIQUE (project_id, provider, period_start, period_end);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_key_hash_key') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_key_hash_key UNIQUE (key_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.notification_preferences'::regclass AND conname = 'notification_preferences_project_id_user_id_category_key') THEN
    ALTER TABLE public.notification_preferences ADD CONSTRAINT notification_preferences_project_id_user_id_category_key UNIQUE (project_id, user_id, category);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_project_id_slug_key') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_project_id_slug_key UNIQUE (project_id, slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.onboarding_progress'::regclass AND conname = 'onboarding_progress_user_id_key') THEN
    ALTER TABLE public.onboarding_progress ADD CONSTRAINT onboarding_progress_user_id_key UNIQUE (user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_project_id_url_key') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_project_id_url_key UNIQUE (project_id, url);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_invitations'::regclass AND conname = 'organization_invitations_token_hash_key') THEN
    ALTER TABLE public.organization_invitations ADD CONSTRAINT organization_invitations_token_hash_key UNIQUE (token_hash);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_members'::regclass AND conname = 'organization_members_organization_id_user_id_key') THEN
    ALTER TABLE public.organization_members ADD CONSTRAINT organization_members_organization_id_user_id_key UNIQUE (organization_id, user_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND conname = 'payment_provider_setups_project_id_provider_key') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_project_id_provider_key UNIQUE (project_id, provider);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_webhook_events'::regclass AND conname = 'payment_webhook_events_provider_provider_event_id_key') THEN
    ALTER TABLE public.payment_webhook_events ADD CONSTRAINT payment_webhook_events_provider_provider_event_id_key UNIQUE (provider, provider_event_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_project_id_sku_key') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_project_id_sku_key UNIQUE (project_id, sku);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.plugin_permissions'::regclass AND conname = 'plugin_permissions_project_id_plugin_id_key') THEN
    ALTER TABLE public.plugin_permissions ADD CONSTRAINT plugin_permissions_project_id_plugin_id_key UNIQUE (project_id, plugin_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_build_id_version_key') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_build_id_version_key UNIQUE (build_id, version);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_launches'::regclass AND conname = 'product_launches_build_id_key') THEN
    ALTER TABLE public.product_launches ADD CONSTRAINT product_launches_build_id_key UNIQUE (build_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_candidate_id_key') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_candidate_id_key UNIQUE (candidate_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_dates'::regclass AND conname = 'radar_dates_natural_key_key') THEN
    ALTER TABLE public.radar_dates ADD CONSTRAINT radar_dates_natural_key_key UNIQUE (natural_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_products'::regclass AND conname = 'radar_products_project_id_natural_key_key') THEN
    ALTER TABLE public.radar_products ADD CONSTRAINT radar_products_project_id_natural_key_key UNIQUE (project_id, natural_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_natural_key_key') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_natural_key_key UNIQUE (natural_key);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND conname = 'radar_sources_slug_key') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_slug_key UNIQUE (slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_operations'::regclass AND conname = 'sales_page_operations_project_id_user_id_message_id_key') THEN
    ALTER TABLE public.sales_page_operations ADD CONSTRAINT sales_page_operations_project_id_user_id_message_id_key UNIQUE (project_id, user_id, message_id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_versions'::regclass AND conname = 'sales_page_versions_page_id_version_key') THEN
    ALTER TABLE public.sales_page_versions ADD CONSTRAINT sales_page_versions_page_id_version_key UNIQUE (page_id, version);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_public_slug_key') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_public_slug_key UNIQUE (public_slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_unique_url') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_unique_url UNIQUE (project_id, site_url, slug);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.site_search_snapshots'::regclass AND conname = 'site_search_snapshots_site_id_key') THEN
    ALTER TABLE public.site_search_snapshots ADD CONSTRAINT site_search_snapshots_site_id_key UNIQUE (site_id);
  END IF;
END $$;

-- 4.3 CHECK CONSTRAINTS (357)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_amount_cents_check') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_amount_cents_check CHECK (amount_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_status_check') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_status_check CHECK (status = ANY (ARRAY['open'::text, 'recovered'::text, 'expired'::text, 'cancelled'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_collections'::regclass AND conname = 'ad_reference_collections_name_check') THEN
    ALTER TABLE public.ad_reference_collections ADD CONSTRAINT ad_reference_collections_name_check CHECK (char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_check CHECK (library_id IS NOT NULL OR library_url IS NOT NULL);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_library_id_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_library_id_check CHECK (library_id IS NULL OR library_id ~ '^[0-9]{5,25}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_library_url_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_library_url_check CHECK (library_url IS NULL OR library_url ~ '^https://'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_notes_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_notes_check CHECK (notes IS NULL OR char_length(notes) <= 1000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_page_name_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_page_name_check CHECK (page_name IS NULL OR char_length(page_name) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_source_check') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_source_check CHECK (source = ANY (ARRAY['meta_ad_library'::text, 'manual_import'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_format_check') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_format_check CHECK (format = ANY (ARRAY['1:1'::text, '4:5'::text, '9:16'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_goal_check') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_goal_check CHECK (goal = ANY (ARRAY['venda'::text, 'quiz'::text, 'contato'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_headline_check') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_headline_check CHECK (char_length(headline) >= 1 AND char_length(headline) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_hook_check') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_hook_check CHECK (hook = ANY (ARRAY['objecao'::text, 'dor_voz'::text, 'beneficio'::text, 'mecanismo'::text, 'data'::text, 'prova_real'::text, 'demonstracao'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_results_source_check') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_results_source_check CHECK (results_source = ANY (ARRAY['MANUAL'::text, 'OBSERVADO'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_check') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_check CHECK (status <> 'paid'::text OR payout_reference IS NOT NULL AND paid_at IS NOT NULL);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_commission_cents_check') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_commission_cents_check CHECK (commission_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_status_check') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_status_check CHECK (status = ANY (ARRAY['pending'::text, 'approved'::text, 'paid'::text, 'reversed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_check') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_check CHECK (commission_type <> 'percentage'::text OR commission_value <= 100);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_code_check') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_code_check CHECK (code ~ '^[A-Za-z0-9_-]{3,40}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_commission_type_check') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_commission_type_check CHECK (commission_type = ANY (ARRAY['percentage'::text, 'fixed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_commission_value_check') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_commission_value_check CHECK (commission_value >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_status_check') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_status_check CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'paused'::text, 'blocked'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.audit_events'::regclass AND conname = 'audit_events_action_check') THEN
    ALTER TABLE public.audit_events ADD CONSTRAINT audit_events_action_check CHECK (action = ANY (ARRAY['insert'::text, 'update'::text, 'delete'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_action_type_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_action_type_check CHECK (action_type = ANY (ARRAY['add_tag'::text, 'set_stage'::text, 'add_note'::text, 'create_alert'::text, 'send_message'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_action_value_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_action_value_check CHECK (char_length(action_value) >= 1 AND char_length(action_value) <= 1000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_condition_source_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_condition_source_check CHECK (condition_source IS NULL OR char_length(condition_source) >= 1 AND char_length(condition_source) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_name_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_trigger_stage_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_trigger_stage_check CHECK (trigger_stage IS NULL OR (trigger_stage = ANY (ARRAY['lead'::text, 'qualified'::text, 'proposal'::text, 'won'::text, 'lost'::text])));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_trigger_type_check') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_trigger_type_check CHECK (trigger_type = ANY (ARRAY['contact_created'::text, 'contact_stage_changed'::text, 'order_paid'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND conname = 'automation_runs_status_check') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_status_check CHECK (status = ANY (ARRAY['executed'::text, 'pending_approval'::text, 'approved'::text, 'rejected'::text, 'skipped'::text, 'failed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND conname = 'caixa_ninja_area_check') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_area_check CHECK (area = ANY (ARRAY['globo'::text, 'banco'::text, 'codigo'::text, 'credencial'::text, 'dinheiro'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND conname = 'caixa_ninja_peso_check') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_peso_check CHECK (peso = ANY (ARRAY['leve'::text, 'pesado'::text, 'bloqueado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND conname = 'caixa_ninja_status_check') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_status_check CHECK (status = ANY (ARRAY['auto_resolvido'::text, 'aguardando'::text, 'risco_assumido'::text, 'enviado_lovable'::text, 'descartado'::text, 'falhou'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_audience_note_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_audience_note_check CHECK (audience_note IS NULL OR char_length(audience_note) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_channel_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_channel_check CHECK (channel = ANY (ARRAY['meta'::text, 'google'::text, 'tiktok'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_countries_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_countries_check CHECK (cardinality(countries) <= 50);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_currency_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_currency_check CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_daily_budget_cents_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_daily_budget_cents_check CHECK (daily_budget_cents IS NULL OR daily_budget_cents >= 100 AND daily_budget_cents <= 100000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_descriptions_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_descriptions_check CHECK (cardinality(descriptions) <= 5);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_headlines_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_headlines_check CHECK (cardinality(headlines) <= 15);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_keywords_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_keywords_check CHECK (cardinality(keywords) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_landing_url_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_landing_url_check CHECK (landing_url IS NULL OR landing_url ~ '^https://'::text AND char_length(landing_url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_name_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_objective_check') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_objective_check CHECK (objective = ANY (ARRAY['sales'::text, 'leads'::text, 'traffic'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_max_daily_budget_cents_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_max_daily_budget_cents_check CHECK (max_daily_budget_cents IS NULL OR max_daily_budget_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_max_daily_spend_cents_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_max_daily_spend_cents_check CHECK (max_daily_spend_cents IS NULL OR max_daily_spend_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_max_total_spend_cents_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_max_total_spend_cents_check CHECK (max_total_spend_cents IS NULL OR max_total_spend_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_min_daily_budget_cents_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_min_daily_budget_cents_check CHECK (min_daily_budget_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_scale_min_roas_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_scale_min_roas_check CHECK (scale_min_roas IS NULL OR scale_min_roas >= 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_scale_step_percent_check') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_scale_step_percent_check CHECK (scale_step_percent >= 0::numeric AND scale_step_percent <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_indice'::regclass AND conname = 'cerebro_indice_status_check') THEN
    ALTER TABLE public.cerebro_indice ADD CONSTRAINT cerebro_indice_status_check CHECK (status = ANY (ARRAY['idle'::text, 'running'::text, 'ok'::text, 'partial'::text, 'error'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_step_order_check') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_step_order_check CHECK (step_order > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_step_type_check') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_step_type_check CHECK (step_type = ANY (ARRAY['upsell'::text, 'downsell'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND conname = 'checkout_sessions_status_check') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_status_check CHECK (status = ANY (ARRAY['started'::text, 'payment_pending'::text, 'paid'::text, 'failed'::text, 'expired'::text, 'cancelled'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_audit_events'::regclass AND conname = 'commerce_audit_events_origin_check') THEN
    ALTER TABLE public.commerce_audit_events ADD CONSTRAINT commerce_audit_events_origin_check CHECK (origin = ANY (ARRAY['verified_webhook'::text, 'server_function'::text, 'db_trigger'::text, 'manager_rpc'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_settings'::regclass AND conname = 'commerce_settings_affiliate_refund_window_days_check') THEN
    ALTER TABLE public.commerce_settings ADD CONSTRAINT commerce_settings_affiliate_refund_window_days_check CHECK (affiliate_refund_window_days >= 0 AND affiliate_refund_window_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_settings'::regclass AND conname = 'commerce_settings_seller_currency_check') THEN
    ALTER TABLE public.commerce_settings ADD CONSTRAINT commerce_settings_seller_currency_check CHECK (seller_currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_asset_type_check') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_asset_type_check CHECK (asset_type = ANY (ARRAY['image'::text, 'video'::text, 'audio'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_rights_note_len') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_rights_note_len CHECK (rights_note IS NULL OR char_length(rights_note) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_storage_path_scope') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_storage_path_scope CHECK (storage_path IS NULL OR storage_path ~~ (project_id::text || '/%'::text)) NOT VALID;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_usage_rights_check') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_usage_rights_check CHECK (usage_rights = ANY (ARRAY['nao_informado'::text, 'proprio'::text, 'licenciado'::text, 'gerado_ia'::text, 'autorizado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND conname = 'creator_projects_aspect_check') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_aspect_check CHECK (aspect = ANY (ARRAY['9:16'::text, '1:1'::text, '4:5'::text, '16:9'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND conname = 'creator_projects_kind_check') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_kind_check CHECK (kind = ANY (ARRAY['video'::text, 'image'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND conname = 'creator_projects_status_check') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_status_check CHECK (status = ANY (ARRAY['draft'::text, 'ready'::text, 'archived'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND conname = 'creator_projects_timeline_size') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_timeline_size CHECK (pg_column_size(timeline) < 500000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_renders'::regclass AND conname = 'creator_renders_status_check') THEN
    ALTER TABLE public.creator_renders ADD CONSTRAINT creator_renders_status_check CHECK (status = ANY (ARRAY['draft'::text, 'queued'::text, 'processing'::text, 'completed'::text, 'failed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_aspect_check') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_aspect_check CHECK (aspect = ANY (ARRAY['9:16'::text, '16:9'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_progress_check') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_progress_check CHECK (progress >= 0 AND progress <= 100);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_prompt_check') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_prompt_check CHECK (char_length(prompt) >= 3 AND char_length(prompt) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_seconds_check') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_seconds_check CHECK (seconds >= 3 AND seconds <= 10);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_status_check') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_status_check CHECK (status = ANY (ARRAY['queued'::text, 'in_progress'::text, 'completed'::text, 'failed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND conname = 'crm_message_templates_body_check') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND conname = 'crm_message_templates_channel_check') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_channel_check CHECK (channel = ANY (ARRAY['email'::text, 'whatsapp'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND conname = 'crm_message_templates_name_check') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND conname = 'crm_message_templates_subject_check') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_subject_check CHECK (subject IS NULL OR char_length(subject) <= 150);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.custom_funnels'::regclass AND conname = 'custom_funnels_name_check') THEN
    ALTER TABLE public.custom_funnels ADD CONSTRAINT custom_funnels_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.custom_funnels'::regclass AND conname = 'custom_funnels_window_days_check') THEN
    ALTER TABLE public.custom_funnels ADD CONSTRAINT custom_funnels_window_days_check CHECK (window_days >= 1 AND window_days <= 90);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_interactions'::regclass AND conname = 'customer_interactions_body_check') THEN
    ALTER TABLE public.customer_interactions ADD CONSTRAINT customer_interactions_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_interactions'::regclass AND conname = 'customer_interactions_kind_check') THEN
    ALTER TABLE public.customer_interactions ADD CONSTRAINT customer_interactions_kind_check CHECK (kind = ANY (ARRAY['note'::text, 'call'::text, 'email'::text, 'whatsapp'::text, 'meeting'::text, 'other'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_status_check') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_status_check CHECK (status = ANY (ARRAY['active'::text, 'paused'::text, 'expired'::text, 'revoked'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_amount_cents_check') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_amount_cents_check CHECK (amount_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_interval_check') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_interval_check CHECK ("interval" = ANY (ARRAY['week'::text, 'month'::text, 'quarter'::text, 'year'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_interval_count_check') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_interval_count_check CHECK (interval_count > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_status_check') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_status_check CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'past_due'::text, 'paused'::text, 'cancelled'::text, 'expired'::text, 'failed'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_consent_check') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_consent_check CHECK (consent_status = ANY (ARRAY['unknown'::text, 'granted'::text, 'revoked'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_entry_mode_check') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_entry_mode_check CHECK (entry_mode = ANY (ARRAY['MANUAL'::text, 'CHECKOUT'::text, 'IMPORT'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_notes_len') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_notes_len CHECK (notes IS NULL OR char_length(notes) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_phone_len') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_phone_len CHECK (phone IS NULL OR char_length(phone) <= 40);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_stage_check') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_stage_check CHECK (stage = ANY (ARRAY['lead'::text, 'qualified'::text, 'proposal'::text, 'won'::text, 'lost'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_tags_max') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_tags_max CHECK (cardinality(tags) <= 20);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_body_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 5000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_channel_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_channel_check CHECK (channel = ANY (ARRAY['instagram'::text, 'facebook_page'::text, 'tiktok'::text, 'youtube'::text, 'linkedin'::text, 'x'::text, 'pinterest'::text, 'telegram_channel'::text, 'email_list'::text, 'blog'::text, 'whatsapp_group'::text, 'telegram_group'::text, 'facebook_group'::text, 'forum'::text, 'other'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_channel_kind_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_channel_kind_check CHECK (channel_kind = ANY (ARRAY['own'::text, 'third_party'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_final_url_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_final_url_check CHECK (final_url IS NULL OR final_url ~ '^https://'::text AND char_length(final_url) <= 2500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_link_url_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_link_url_check CHECK (link_url IS NULL OR link_url ~ '^https://'::text AND char_length(link_url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_published_url_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_published_url_check CHECK (published_url IS NULL OR published_url ~ '^https://'::text AND char_length(published_url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_status_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_status_check CHECK (status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'published'::text, 'canceled'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_utm_campaign_check') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_utm_campaign_check CHECK (utm_campaign IS NULL OR char_length(utm_campaign) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_check') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_check CHECK (conversions <= sample_size);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_conversions_check') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_conversions_check CHECK (conversions >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_note_check') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_note_check CHECK (note IS NULL OR char_length(note) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_sample_size_check') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_sample_size_check CHECK (sample_size >= 1 AND sample_size <= 1000000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_variant_check') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_variant_check CHECK (variant = ANY (ARRAY['A'::text, 'B'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_decision_note_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_decision_note_check CHECK (decision_note IS NULL OR char_length(decision_note) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_hypothesis_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_hypothesis_check CHECK (hypothesis IS NULL OR char_length(hypothesis) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_min_sample_per_variant_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_min_sample_per_variant_check CHECK (min_sample_per_variant >= 30 AND min_sample_per_variant <= 1000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_name_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_source_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_source_check CHECK (source = ANY (ARRAY['campaigns'::text, 'manual'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_status_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_status_check CHECK (status = ANY (ARRAY['running'::text, 'finished'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_variant_a_label_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_variant_a_label_check CHECK (char_length(variant_a_label) >= 1 AND char_length(variant_a_label) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_variant_b_label_check') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_variant_b_label_check CHECK (char_length(variant_b_label) >= 1 AND char_length(variant_b_label) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_aspect_check') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_aspect_check CHECK (aspect = ANY (ARRAY['1:1'::text, '4:5'::text, '9:16'::text, '16:9'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_mode_check') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_mode_check CHECK (mode = ANY (ARRAY['texto'::text, 'edicao'::text, 'variacao'::text, 'fundo'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_model_check') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_model_check CHECK (char_length(model) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_prompt_check') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_prompt_check CHECK (char_length(prompt) >= 3 AND char_length(prompt) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_purpose_check') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_purpose_check CHECK (char_length(purpose) <= 40);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_details_check') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_details_check CHECK (char_length(details) <= 4000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_kind_check') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_kind_check CHECK (kind = ANY (ARRAY['personagem'::text, 'cenario'::text, 'identidade'::text, 'prompt'::text, 'roteiro'::text, 'preferencia'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_name_check') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND conname = 'fila_publicacao_organica_tentativas_check') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_tentativas_check CHECK (tentativas >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_base_currency_check') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_base_currency_check CHECK (base_currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_check') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_check CHECK (base_currency <> quote_currency);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_quote_currency_check') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_quote_currency_check CHECK (quote_currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_rate_check') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_rate_check CHECK (rate > 0::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_source_check') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_source_check CHECK (length(TRIM(BOTH FROM source)) >= 3);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.geo_demand_index'::regclass AND conname = 'geo_demand_index_intensity_check') THEN
    ALTER TABLE public.geo_demand_index ADD CONSTRAINT geo_demand_index_intensity_check CHECK (intensity >= 0::numeric AND intensity <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_connections'::regclass AND conname = 'github_brain_connections_level_check') THEN
    ALTER TABLE public.github_brain_connections ADD CONSTRAINT github_brain_connections_level_check CHECK (level = ANY (ARRAY[1, 2]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_connections'::regclass AND conname = 'github_brain_connections_repository_check') THEN
    ALTER TABLE public.github_brain_connections ADD CONSTRAINT github_brain_connections_repository_check CHECK (repository ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_connections'::regclass AND conname = 'github_brain_connections_status_check') THEN
    ALTER TABLE public.github_brain_connections ADD CONSTRAINT github_brain_connections_status_check CHECK (status = ANY (ARRAY['saved'::text, 'connected'::text, 'failed'::text, 'revoked'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_batches'::regclass AND conname = 'idea_batches_mode_check') THEN
    ALTER TABLE public.idea_batches ADD CONSTRAINT idea_batches_mode_check CHECK (mode = ANY (ARRAY['ia'::text, 'molde'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_batches'::regclass AND conname = 'idea_batches_quantity_check') THEN
    ALTER TABLE public.idea_batches ADD CONSTRAINT idea_batches_quantity_check CHECK (quantity >= 1 AND quantity <= 20);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_feedback'::regclass AND conname = 'idea_feedback_kind_check') THEN
    ALTER TABLE public.idea_feedback ADD CONSTRAINT idea_feedback_kind_check CHECK (kind = ANY (ARRAY['ok'::text, 'nao_ok'::text, 'up'::text, 'down'::text, 'undo'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_endpoints'::regclass AND conname = 'inbound_webhook_endpoints_label_check') THEN
    ALTER TABLE public.inbound_webhook_endpoints ADD CONSTRAINT inbound_webhook_endpoints_label_check CHECK (char_length(btrim(label)) >= 1 AND char_length(btrim(label)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_endpoints'::regclass AND conname = 'inbound_webhook_endpoints_provider_check') THEN
    ALTER TABLE public.inbound_webhook_endpoints ADD CONSTRAINT inbound_webhook_endpoints_provider_check CHECK (provider = ANY (ARRAY['generic'::text, 'kiwify'::text, 'hotmart'::text, 'zypher'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_events'::regclass AND conname = 'inbound_webhook_events_event_key_check') THEN
    ALTER TABLE public.inbound_webhook_events ADD CONSTRAINT inbound_webhook_events_event_key_check CHECK (char_length(event_key) >= 1 AND char_length(event_key) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_secrets'::regclass AND conname = 'inbound_webhook_secrets_secret_check') THEN
    ALTER TABLE public.inbound_webhook_secrets ADD CONSTRAINT inbound_webhook_secrets_secret_check CHECK (char_length(secret) >= 8 AND char_length(secret) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_commission_text_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_commission_text_check CHECK (commission_text IS NULL OR char_length(commission_text) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_kind_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_kind_check CHECK (kind = ANY (ARRAY['afiliado'::text, 'marketplace'::text, 'servico'::text, 'infoproduto'::text, 'produto_fisico'::text, 'outro'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_name_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_name_check CHECK (char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_notes_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_notes_check CHECK (notes IS NULL OR char_length(notes) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_payout_terms_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_payout_terms_check CHECK (payout_terms IS NULL OR char_length(payout_terms) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_risk_level_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_risk_level_check CHECK (risk_level = ANY (ARRAY['nao_avaliado'::text, 'baixo'::text, 'atencao'::text, 'alto'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_source_url_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_source_url_check CHECK (source_url IS NULL OR char_length(source_url) <= 500 AND source_url ~* '^https://'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_status_check') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_status_check CHECK (status = ANY (ARRAY['investigar'::text, 'em_analise'::text, 'aprovada'::text, 'descartada'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_estado'::regclass AND conname = 'infra_estado_provedor_check') THEN
    ALTER TABLE public.infra_estado ADD CONSTRAINT infra_estado_provedor_check CHECK (provedor ~ '^[a-z_]{2,30}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_estado'::regclass AND conname = 'infra_estado_selo_check') THEN
    ALTER TABLE public.infra_estado ADD CONSTRAINT infra_estado_selo_check CHECK (selo = ANY (ARRAY['OBSERVADO'::text, 'MANUAL'::text, 'AGUARDANDO CONEXÃO'::text, 'INDISPONÍVEL'::text, 'DESATUALIZADO'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_eventos'::regclass AND conname = 'infra_eventos_severidade_check') THEN
    ALTER TABLE public.infra_eventos ADD CONSTRAINT infra_eventos_severidade_check CHECK (severidade = ANY (ARRAY['info'::text, 'atencao'::text, 'critico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_eventos'::regclass AND conname = 'infra_eventos_tipo_check') THEN
    ALTER TABLE public.infra_eventos ADD CONSTRAINT infra_eventos_tipo_check CHECK (tipo = ANY (ARRAY['deploy_ok'::text, 'deploy_falhou'::text, 'site_fora'::text, 'site_voltou'::text, 'erro_novo'::text, 'uso_alto'::text, 'chave_expirando'::text, 'banco_atencao'::text, 'banco_ok'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND conname = 'integration_audit_logs_outcome_check') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_outcome_check CHECK (outcome = ANY (ARRAY['success'::text, 'failure'::text, 'blocked'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_status_check') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_status_check CHECK (status = ANY (ARRAY['pending'::text, 'connected'::text, 'expired'::text, 'revoked'::text, 'error'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_sync_status_check') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_sync_status_check CHECK (sync_status = ANY (ARRAY['never'::text, 'running'::text, 'healthy'::text, 'stale'::text, 'error'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.intelligence_engine_runs'::regclass AND conname = 'intelligence_engine_runs_status_check') THEN
    ALTER TABLE public.intelligence_engine_runs ADD CONSTRAINT intelligence_engine_runs_status_check CHECK (status = ANY (ARRAY['running'::text, 'success'::text, 'error'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_observations'::regclass AND conname = 'market_radar_observations_evidence_status_check') THEN
    ALTER TABLE public.market_radar_observations ADD CONSTRAINT market_radar_observations_evidence_status_check CHECK (evidence_status = ANY (ARRAY['OBSERVADO'::text, 'ESTIMADO'::text, 'DEMONSTRAÇÃO'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_category_check') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_category_check CHECK (category IS NULL OR char_length(btrim(category)) >= 1 AND char_length(btrim(category)) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_entry_mode_check') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_entry_mode_check CHECK (entry_mode = ANY (ARRAY['coletado'::text, 'manual'::text, 'importado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_offer_type_check') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_offer_type_check CHECK (offer_type = ANY (ARRAY['infoproduto'::text, 'fisico'::text, 'desconhecido'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_trend_check') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_trend_check CHECK (trend = ANY (ARRAY['EM ALTA'::text, 'ESTÁVEL'::text, 'EM BAIXA'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_criterion_check') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_criterion_check CHECK (criterion = ANY (ARRAY['volume_busca'::text, 'concorrencia_anuncio'::text, 'engajamento_social'::text, 'tendencia_crescimento'::text, 'dor_real_publico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_normalized_value_check') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_normalized_value_check CHECK (normalized_value >= 0::numeric AND normalized_value <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_source_check') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_source_check CHECK (source = ANY (ARRAY['meta_ad_library'::text, 'search_console'::text, 'keyword_planner'::text, 'youtube'::text, 'reddit'::text, 'google_trends'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_action_logs'::regclass AND conname = 'media_action_logs_mode_check') THEN
    ALTER TABLE public.media_action_logs ADD CONSTRAINT media_action_logs_mode_check CHECK (mode = ANY (ARRAY['preview'::text, 'execute'::text, 'auto_pause'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_action_logs'::regclass AND conname = 'media_action_logs_outcome_check') THEN
    ALTER TABLE public.media_action_logs ADD CONSTRAINT media_action_logs_outcome_check CHECK (outcome = ANY (ARRAY['success'::text, 'failure'::text, 'blocked'::text, 'dry_run'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_chat_messages'::regclass AND conname = 'ninja_ai_chat_messages_role_check') THEN
    ALTER TABLE public.ninja_ai_chat_messages ADD CONSTRAINT ninja_ai_chat_messages_role_check CHECK (role = ANY (ARRAY['user'::text, 'assistant'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_governance'::regclass AND conname = 'ninja_ai_governance_alert_threshold_percent_check') THEN
    ALTER TABLE public.ninja_ai_governance ADD CONSTRAINT ninja_ai_governance_alert_threshold_percent_check CHECK (alert_threshold_percent >= 1 AND alert_threshold_percent <= 100);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_governance'::regclass AND conname = 'ninja_ai_governance_monthly_budget_cents_check') THEN
    ALTER TABLE public.ninja_ai_governance ADD CONSTRAINT ninja_ai_governance_monthly_budget_cents_check CHECK (monthly_budget_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_idempotency'::regclass AND conname = 'ninja_api_idempotency_idempotency_key_check') THEN
    ALTER TABLE public.ninja_api_idempotency ADD CONSTRAINT ninja_api_idempotency_idempotency_key_check CHECK (char_length(idempotency_key) >= 1 AND char_length(idempotency_key) <= 256);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_key_hash_check') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_key_hash_check CHECK (key_hash ~ '^[0-9a-f]{64}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_key_prefix_check') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_key_prefix_check CHECK (key_prefix ~ '^ninja_live_[A-Za-z0-9_-]{5}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_name_check') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_name_check CHECK (char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_scopes_check') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_scopes_check CHECK (cardinality(scopes) >= 1 AND cardinality(scopes) <= 6 AND scopes <@ ARRAY['events:write'::text, 'metrics:read'::text, 'orders:read'::text, 'campaigns:read'::text, 'attribution:read'::text, 'products:read'::text]);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_fraud_alerts'::regclass AND conname = 'ninja_fraud_alerts_severity_check') THEN
    ALTER TABLE public.ninja_fraud_alerts ADD CONSTRAINT ninja_fraud_alerts_severity_check CHECK (severity = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'critical'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_fraud_alerts'::regclass AND conname = 'ninja_fraud_alerts_status_check') THEN
    ALTER TABLE public.ninja_fraud_alerts ADD CONSTRAINT ninja_fraud_alerts_status_check CHECK (status = ANY (ARRAY['review_required'::text, 'reviewed'::text, 'dismissed'::text, 'resolved'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.notification_preferences'::regclass AND conname = 'notification_preferences_category_check') THEN
    ALTER TABLE public.notification_preferences ADD CONSTRAINT notification_preferences_category_check CHECK (category = ANY (ARRAY['desempenho'::text, 'conversao'::text, 'rastreamento'::text, 'ia'::text, 'outros'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.notification_preferences'::regclass AND conname = 'notification_preferences_min_severity_check') THEN
    ALTER TABLE public.notification_preferences ADD CONSTRAINT notification_preferences_min_severity_check CHECK (min_severity = ANY (ARRAY['info'::text, 'warning'::text, 'critical'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_audience_type_check') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_audience_type_check CHECK (audience_type = ANY (ARRAY['cliente_final'::text, 'profissional'::text, 'misto'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_quality_check') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_quality_check CHECK (quality = ANY (ARRAY['-1'::integer, 1]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_saturation_check') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_saturation_check CHECK (saturation = ANY (ARRAY['baixa'::text, 'media'::text, 'alta'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_seal_check') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_seal_check CHECK (seal = ANY (ARRAY['HIPOTESE_IA'::text, 'MOLDE'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_status_check') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_status_check CHECK (status = ANY (ARRAY['nova'::text, 'aprovada'::text, 'descartada'::text, 'arquivada'::text, 'em_producao'::text, 'em_teste'::text, 'escalando'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plan_versions'::regclass AND conname = 'offer_plan_versions_author_check') THEN
    ALTER TABLE public.offer_plan_versions ADD CONSTRAINT offer_plan_versions_author_check CHECK (author = ANY (ARRAY['eu'::text, 'ia'::text, 'chat'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND conname = 'offer_plans_name_check') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_name_check CHECK (char_length(name) >= 2 AND char_length(name) <= 140);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND conname = 'offer_plans_status_check') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_status_check CHECK (status = ANY (ARRAY['rascunho'::text, 'aprovada'::text, 'em_producao'::text, 'em_teste'::text, 'escalando'::text, 'pausada'::text, 'encerrada'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_currency_check') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_price_cents_check') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_price_cents_check CHECK (price_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_status_check') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_status_check CHECK (status = ANY (ARRAY['draft'::text, 'active'::text, 'archived'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_amount_cents_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_amount_cents_check CHECK (amount_cents > 0 AND amount_cents <= '100000000000'::bigint);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_category_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_category_check CHECK (category = ANY (ARRAY['ferramenta'::text, 'equipe'::text, 'servico'::text, 'imposto_fixo'::text, 'outro'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_check CHECK (ends_on IS NULL OR ends_on >= starts_on);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_currency_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_name_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_name_check CHECK (char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_notes_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_notes_check CHECK (notes IS NULL OR char_length(notes) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_recurrence_check') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_recurrence_check CHECK (recurrence = ANY (ARRAY['mensal'::text, 'unico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_score_weights'::regclass AND conname = 'opportunity_score_weights_criterion_check') THEN
    ALTER TABLE public.opportunity_score_weights ADD CONSTRAINT opportunity_score_weights_criterion_check CHECK (criterion = ANY (ARRAY['volume_busca'::text, 'concorrencia_anuncio'::text, 'engajamento_social'::text, 'tendencia_crescimento'::text, 'dor_real_publico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_score_weights'::regclass AND conname = 'opportunity_score_weights_weight_check') THEN
    ALTER TABLE public.opportunity_score_weights ADD CONSTRAINT opportunity_score_weights_weight_check CHECK (weight > 0::numeric AND weight <= 1::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND conname = 'opportunity_scores_opportunity_score_check') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_opportunity_score_check CHECK (opportunity_score >= 0::numeric AND opportunity_score <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND conname = 'opportunity_scores_trend_check') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_trend_check CHECK (trend = ANY (ARRAY['alta'::text, 'estavel'::text, 'baixa'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_quantity_check') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_quantity_check CHECK (quantity > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_name_check') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_niche_check') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_niche_check CHECK (char_length(niche) >= 1 AND char_length(niche) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_rules_note_check') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_rules_note_check CHECK (rules_note IS NULL OR char_length(rules_note) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_url_check') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_url_check CHECK (url ~ '^https://'::text AND char_length(url) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_invitations'::regclass AND conname = 'organization_invitations_token_hash_check') THEN
    ALTER TABLE public.organization_invitations ADD CONSTRAINT organization_invitations_token_hash_check CHECK (token_hash ~ '^[0-9a-f]{64}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND conname = 'payment_provider_setups_mode_check') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_mode_check CHECK (mode = ANY (ARRAY['sandbox'::text, 'production'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND conname = 'payment_provider_setups_provider_check') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_provider_check CHECK (provider = ANY (ARRAY['stripe'::text, 'mercado_pago'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND conname = 'payment_provider_setups_status_check') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_status_check CHECK (status = ANY (ARRAY['not_configured'::text, 'ready_for_test'::text, 'verified'::text, 'disabled'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_currency_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_price_cents_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_price_cents_check CHECK (price_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_sku_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_sku_check CHECK (sku ~ '^[A-Za-z0-9._-]{2,64}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_status_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_status_check CHECK (status = ANY (ARRAY['active'::text, 'inactive'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_stock_on_hand_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_stock_on_hand_check CHECK (stock_on_hand >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_weight_grams_check') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_weight_grams_check CHECK (weight_grams >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_analyses'::regclass AND conname = 'product_analyses_verdict_check') THEN
    ALTER TABLE public.product_analyses ADD CONSTRAINT product_analyses_verdict_check CHECK (verdict = ANY (ARRAY['promissora'::text, 'mais_dados'::text, 'teste_limitado'::text, 'risco_elevado'::text, 'nao_recomendado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_file_bytes_check') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_file_bytes_check CHECK (file_bytes IS NULL OR file_bytes >= 1 AND file_bytes <= 52428800);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_file_path_check') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_file_path_check CHECK (file_path IS NULL OR char_length(file_path) <= 400);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_note_check') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_note_check CHECK (note IS NULL OR char_length(note) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_page_count_check') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_page_count_check CHECK (page_count IS NULL OR page_count >= 1 AND page_count <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_audience_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_audience_check CHECK (audience IS NULL OR char_length(audience) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_currency_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_depth_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_depth_check CHECK (depth = ANY (ARRAY['essencial'::text, 'completo'::text, 'aprofundado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_goal_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_goal_check CHECK (goal IS NULL OR char_length(goal) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_language_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_language_check CHECK (language ~ '^[a-z]{2}(-[A-Z]{2})?$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_payment_fee_pct_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_payment_fee_pct_check CHECK (payment_fee_pct IS NULL OR payment_fee_pct >= 0::numeric AND payment_fee_pct <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_planned_price_cents_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_planned_price_cents_check CHECK (planned_price_cents IS NULL OR planned_price_cents >= 0 AND planned_price_cents <= 100000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_product_type_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_product_type_check CHECK (product_type = ANY (ARRAY['ebook'::text, 'guia'::text, 'apostila'::text, 'manual'::text, 'livro'::text, 'curso'::text, 'minicurso'::text, 'template'::text, 'planilha'::text, 'checklist'::text, 'caderno_exercicios'::text, 'kit'::text, 'material_apoio'::text, 'fisico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_rights_basis_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_rights_basis_check CHECK (rights_basis = ANY (ARRAY['own_content'::text, 'licensed_candidate'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_status_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_status_check CHECK (status = ANY (ARRAY['em_preparacao'::text, 'pronto_revisao'::text, 'aprovado_venda'::text, 'publicado'::text, 'arquivado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_tax_pct_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_tax_pct_check CHECK (tax_pct IS NULL OR tax_pct >= 0::numeric AND tax_pct <= 100::numeric);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_title_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_title_check CHECK (char_length(title) >= 2 AND char_length(title) <= 160);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_unit_cost_cents_check') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_unit_cost_cents_check CHECK (unit_cost_cents IS NULL OR unit_cost_cents >= 0 AND unit_cost_cents <= 100000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_audience_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_audience_check CHECK (audience IS NULL OR char_length(audience) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_category_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_category_check CHECK (category IS NULL OR char_length(category) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_confidence_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_confidence_check CHECK (confidence = ANY (ARRAY['observado'::text, 'estimado'::text, 'hipotese'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_country_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_country_check CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_currency_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_currency_check CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_description_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_description_check CHECK (description IS NULL OR char_length(description) <= 4000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_distribution_model_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_distribution_model_check CHECK (distribution_model IS NULL OR char_length(distribution_model) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_format_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_format_check CHECK (format = ANY (ARRAY['ebook'::text, 'pdf'::text, 'curso'::text, 'minicurso'::text, 'aula'::text, 'template'::text, 'planilha'::text, 'checklist'::text, 'kit'::text, 'guia'::text, 'apostila'::text, 'fisico'::text, 'outro'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_language_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_language_check CHECK (language IS NULL OR language ~ '^[a-z]{2}(-[A-Z]{2})?$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_niche_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_niche_check CHECK (niche IS NULL OR char_length(niche) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_notes_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_notes_check CHECK (notes IS NULL OR char_length(notes) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_observed_price_cents_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_observed_price_cents_check CHECK (observed_price_cents IS NULL OR observed_price_cents >= 0 AND observed_price_cents <= 100000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_product_kind_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_product_kind_check CHECK (product_kind = ANY (ARRAY['digital'::text, 'fisico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_source_id_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_source_id_check CHECK (source_id = ANY (ARRAY['manual'::text, 'url_manual'::text, 'radar_ofertas'::text, 'radar_sinais'::text, 'google_ads'::text, 'oportunidades_renda'::text, 'drive_de_pobre'::text, 'ia_hipotese'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_source_url_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_source_url_check CHECK (source_url IS NULL OR source_url ~ '^https?://'::text AND char_length(source_url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_status_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_status_check CHECK (status = ANY (ARRAY['encontrado'::text, 'em_analise'::text, 'aguardando_direitos'::text, 'aprovado'::text, 'arquivado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_title_check') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_title_check CHECK (char_length(title) >= 2 AND char_length(title) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_blocked_rights_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_blocked_rights_check CHECK (blocked_rights >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_country_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_country_check CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_duplicates_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_duplicates_check CHECK (duplicates >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_found_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_found_check CHECK (found >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_imported_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_imported_check CHECK (imported >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_method_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_method_check CHECK (char_length(method) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_query_check') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_query_check CHECK (char_length(query) >= 1 AND char_length(query) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_holder_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_holder_check CHECK (holder IS NULL OR char_length(holder) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_license_doc_url_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_license_doc_url_check CHECK (license_doc_url IS NULL OR license_doc_url ~ '^https://'::text AND char_length(license_doc_url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_origin_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_origin_check CHECK (origin IS NULL OR char_length(origin) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_restrictions_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_restrictions_check CHECK (restrictions IS NULL OR char_length(restrictions) <= 1000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_rights_class_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_rights_class_check CHECK (rights_class = ANY (ARRAY['own_content'::text, 'plr_verified'::text, 'mrr_verified'::text, 'resale_verified'::text, 'public_domain_verified'::text, 'free_no_resale'::text, 'unknown'::text, 'protected'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_url_check') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_url_check CHECK (url IS NULL OR url ~ '^https://'::text AND char_length(url) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_manual_stage_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_manual_stage_check CHECK (manual_stage IS NULL OR (manual_stage = ANY (ARRAY['em_teste'::text, 'validado_criterio'::text, 'suspenso'::text])));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_mode_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_mode_check CHECK (mode = ANY (ARRAY['own'::text, 'affiliate'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_name_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_name_check CHECK (char_length(btrim(name)) >= 1 AND char_length(btrim(name)) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_next_action_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_next_action_check CHECK (next_action IS NULL OR char_length(next_action) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_validation_criterion_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_validation_criterion_check CHECK (validation_criterion IS NULL OR char_length(validation_criterion) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_validation_period_check') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_validation_period_check CHECK (validation_period IS NULL OR char_length(validation_period) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND conname = 'production_briefs_status_check') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_status_check CHECK (status = ANY (ARRAY['rascunho'::text, 'aprovado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND conname = 'production_briefs_title_check') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_title_check CHECK (char_length(title) >= 1 AND char_length(title) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.products'::regclass AND conname = 'products_affiliate_refund_window_days_check') THEN
    ALTER TABLE public.products ADD CONSTRAINT products_affiliate_refund_window_days_check CHECK (affiliate_refund_window_days >= 0 AND affiliate_refund_window_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_collections'::regclass AND conname = 'radar_collections_status_check') THEN
    ALTER TABLE public.radar_collections ADD CONSTRAINT radar_collections_status_check CHECK (status = ANY (ARRAY['rodando'::text, 'sucesso'::text, 'erro'::text, 'parcial'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_collections'::regclass AND conname = 'radar_collections_trigger_check') THEN
    ALTER TABLE public.radar_collections ADD CONSTRAINT radar_collections_trigger_check CHECK (trigger = ANY (ARRAY['agendada'::text, 'manual'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_countries'::regclass AND conname = 'radar_countries_iso_num_format') THEN
    ALTER TABLE public.radar_countries ADD CONSTRAINT radar_countries_iso_num_format CHECK (iso_num IS NULL OR iso_num ~ '^[0-9]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_custom_dates'::regclass AND conname = 'radar_custom_dates_name_check') THEN
    ALTER TABLE public.radar_custom_dates ADD CONSTRAINT radar_custom_dates_name_check CHECK (char_length(btrim(name)) >= 2 AND char_length(btrim(name)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_dates'::regclass AND conname = 'radar_dates_kind_check') THEN
    ALTER TABLE public.radar_dates ADD CONSTRAINT radar_dates_kind_check CHECK (kind = ANY (ARRAY['feriado'::text, 'comercial'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_products'::regclass AND conname = 'radar_products_origin_check') THEN
    ALTER TABLE public.radar_products ADD CONSTRAINT radar_products_origin_check CHECK (origin = ANY (ARRAY['OBSERVED'::text, 'MANUAL'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_products'::regclass AND conname = 'radar_products_product_kind_check') THEN
    ALTER TABLE public.radar_products ADD CONSTRAINT radar_products_product_kind_check CHECK (product_kind = ANY (ARRAY['info'::text, 'fisico'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_currency_check') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_daily_cap_cents_check') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_daily_cap_cents_check CHECK (daily_cap_cents IS NULL OR daily_cap_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_max_test_cost_cents_check') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_max_test_cost_cents_check CHECK (max_test_cost_cents >= 100 AND max_test_cost_cents <= 100000000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_monthly_cap_cents_check') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_monthly_cap_cents_check CHECK (monthly_cap_cents IS NULL OR monthly_cap_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_weekly_cap_cents_check') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_weekly_cap_cents_check CHECK (weekly_cap_cents IS NULL OR weekly_cap_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_confidence_check') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_confidence_check CHECK (confidence = ANY (ARRAY['alta'::text, 'media'::text, 'baixa'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_signal_type_check') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_signal_type_check CHECK (signal_type = ANY (ARRAY['oferta'::text, 'busca'::text, 'video'::text, 'best_seller'::text, 'venda_propria'::text, 'anuncio'::text, 'interesse'::text, 'contexto'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_source_type_check') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_source_type_check CHECK (source_type = ANY (ARRAY['observado'::text, 'manual'::text, 'estimado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_trend_check') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_trend_check CHECK (trend IS NULL OR (trend = ANY (ARRAY['alta'::text, 'estavel'::text, 'baixa'::text])));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND conname = 'radar_sources_cadence_minutes_check') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_cadence_minutes_check CHECK (cadence_minutes IS NULL OR cadence_minutes >= 15);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND conname = 'radar_sources_collector_status_check') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_collector_status_check CHECK (collector_status = ANY (ARRAY['pronto'::text, 'planejado'::text, 'sem_coleta'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND conname = 'radar_sources_kind_check') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_kind_check CHECK (kind = ANY (ARRAY['api_oficial'::text, 'aprovacao'::text, 'assistido'::text, 'manual'::text, 'interno'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_sources'::regclass AND conname = 'radar_sources_state_check') THEN
    ALTER TABLE public.radar_sources ADD CONSTRAINT radar_sources_state_check CHECK (state = ANY (ARRAY['aguardando_primeira_coleta'::text, 'aguardando_credenciais'::text, 'aguardando_aprovacao'::text, 'conectada'::text, 'erro'::text, 'expirada'::text, 'cota_esgotada'::text, 'assistido'::text, 'planejado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_currency_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_duration_days_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_duration_days_check CHECK (duration_days >= 1 AND duration_days <= 30);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_escalation_justification_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_escalation_justification_check CHECK (escalation_justification IS NULL OR char_length(escalation_justification) <= 1000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_evidence_level_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_evidence_level_check CHECK (evidence_level IS NULL OR evidence_level >= 1 AND evidence_level <= 5);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_hypothesis_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_hypothesis_check CHECK (char_length(btrim(hypothesis)) >= 5 AND char_length(btrim(hypothesis)) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_learning_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_learning_check CHECK (learning IS NULL OR char_length(learning) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_max_cost_cents_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_max_cost_cents_check CHECK (max_cost_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_outcome_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_outcome_check CHECK (outcome IS NULL OR (outcome = ANY (ARRAY['acertou'::text, 'errou'::text, 'inconclusivo'::text])));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_result_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_result_check CHECK (result IS NULL OR char_length(result) <= 1000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_revenue_cents_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_revenue_cents_check CHECK (revenue_cents IS NULL OR revenue_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_spent_cents_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_spent_cents_check CHECK (spent_cents IS NULL OR spent_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_status_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_status_check CHECK (status = ANY (ARRAY['rascunho'::text, 'em_andamento'::text, 'encerrado'::text, 'arquivado'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_stop_rule_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_stop_rule_check CHECK (char_length(btrim(stop_rule)) >= 5 AND char_length(btrim(stop_rule)) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_target_metric_check') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_target_metric_check CHECK (target_metric IS NULL OR char_length(target_metric) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_events'::regclass AND conname = 'sales_page_events_kind_check') THEN
    ALTER TABLE public.sales_page_events ADD CONSTRAINT sales_page_events_kind_check CHECK (kind = ANY (ARRAY['view'::text, 'quiz_complete'::text, 'cta_click'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_date_overrides'::regclass AND conname = 'seasonal_date_overrides_ad_days_check') THEN
    ALTER TABLE public.seasonal_date_overrides ADD CONSTRAINT seasonal_date_overrides_ad_days_check CHECK (ad_days >= 1 AND ad_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_date_overrides'::regclass AND conname = 'seasonal_date_overrides_production_days_check') THEN
    ALTER TABLE public.seasonal_date_overrides ADD CONSTRAINT seasonal_date_overrides_production_days_check CHECK (production_days >= 1 AND production_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_ad_days_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_ad_days_check CHECK (ad_days >= 1 AND ad_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_day_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_day_check CHECK (day >= 1 AND day <= 31);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_month_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_month_check CHECK (month >= 1 AND month <= 12);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_name_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_name_check CHECK (char_length(name) >= 2 AND char_length(name) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_origin_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_origin_check CHECK (origin = ANY (ARRAY['manual'::text, 'sugerida_ia'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_production_days_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_production_days_check CHECK (production_days >= 1 AND production_days <= 365);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_strength_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_strength_check CHECK (strength = ANY (ARRAY['forte'::text, 'nicho'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_year_check') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_year_check CHECK (year >= 2020 AND year <= 2100);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_currency_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_currency_check CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_description_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_description_check CHECK (char_length(btrim(description)) >= 20 AND char_length(btrim(description)) <= 2000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_image_url_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_image_url_check CHECK (image_url IS NULL OR image_url ~* '^https://'::text AND char_length(image_url) <= 500);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_locale_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_locale_check CHECK (locale ~ '^[a-z]{2}-[A-Z]{2}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_meta_description_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_meta_description_check CHECK (meta_description IS NULL OR char_length(meta_description) <= 170);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_price_cents_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_price_cents_check CHECK (price_cents IS NULL OR price_cents > 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_price_currency') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_price_currency CHECK ((price_cents IS NULL) = (currency IS NULL));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_product_name_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_product_name_check CHECK (char_length(btrim(product_name)) >= 2 AND char_length(btrim(product_name)) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_site_url_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_site_url_check CHECK (site_url ~ '^https://[a-z0-9.-]+(:[0-9]+)?$'::text AND char_length(site_url) <= 200);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_slug_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$'::text AND char_length(slug) <= 120);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_title_check') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_title_check CHECK (title IS NULL OR char_length(title) <= 70);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_check CHECK (max_weight_grams IS NULL OR max_weight_grams >= min_weight_grams);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_check1') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_check1 CHECK (max_order_cents IS NULL OR max_order_cents >= min_order_cents);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_country_code_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_country_code_check CHECK (country_code ~ '^[A-Z]{2}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_currency_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_method_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_method_check CHECK (length(TRIM(BOTH FROM method)) >= 2 AND length(TRIM(BOTH FROM method)) <= 60);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_min_order_cents_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_min_order_cents_check CHECK (min_order_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_min_weight_grams_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_min_weight_grams_check CHECK (min_weight_grams >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_postal_prefix_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_postal_prefix_check CHECK (postal_prefix IS NULL OR postal_prefix ~ '^[A-Za-z0-9-]{1,12}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_price_cents_check') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_price_cents_check CHECK (price_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.site_search_snapshots'::regclass AND conname = 'site_search_snapshots_status_check') THEN
    ALTER TABLE public.site_search_snapshots ADD CONSTRAINT site_search_snapshots_status_check CHECK (status = ANY (ARRAY['ok'::text, 'escolher_propriedade'::text, 'sem_propriedade'::text, 'sem_acesso'::text, 'nao_conectado'::text, 'erro'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sites'::regclass AND conname = 'sites_base_url_check') THEN
    ALTER TABLE public.sites ADD CONSTRAINT sites_base_url_check CHECK (base_url ~ '^https://[a-z0-9.-]+\.[a-z]{2,}(:[0-9]+)?$'::text AND char_length(base_url) <= 300);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sites'::regclass AND conname = 'sites_name_check') THEN
    ALTER TABLE public.sites ADD CONSTRAINT sites_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND conname = 'stock_movements_delta_check') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_delta_check CHECK (delta <> 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND conname = 'stock_movements_kind_check') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_kind_check CHECK (kind = ANY (ARRAY['adjustment'::text, 'sale'::text, 'return'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_check CHECK (max_order_cents IS NULL OR max_order_cents >= min_order_cents);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_check1') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_check1 CHECK (valid_until IS NULL OR valid_until >= valid_from);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_check2') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_check2 CHECK ((rate_bps IS NOT NULL) <> (fixed_cents IS NOT NULL));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_check3') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_check3 CHECK (fixed_cents IS NULL OR currency IS NOT NULL);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_country_code_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_country_code_check CHECK (country_code ~ '^[A-Z]{2}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_currency_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_currency_check CHECK (currency ~ '^[A-Z]{3}$'::text);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_fixed_cents_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_fixed_cents_check CHECK (fixed_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_min_order_cents_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_min_order_cents_check CHECK (min_order_cents >= 0);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_name_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_name_check CHECK (length(TRIM(BOTH FROM name)) >= 2 AND length(TRIM(BOTH FROM name)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_rate_bps_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_rate_bps_check CHECK (rate_bps >= 0 AND rate_bps <= 10000);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_source_note_check') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_source_note_check CHECK (length(TRIM(BOTH FROM source_note)) >= 3);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_body_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_body_check CHECK (length(TRIM(BOTH FROM body)) >= 40);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_check CHECK (effective_until IS NULL OR effective_from IS NULL OR effective_until > effective_from);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_kind_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_kind_check CHECK (kind = ANY (ARRAY['guarantee'::text, 'refund'::text, 'privacy'::text, 'terms'::text, 'shipping'::text, 'other'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_period_days_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_period_days_check CHECK (period_days >= 0 AND period_days <= 3650);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_status_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_status_check CHECK (status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text]));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_title_check') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_title_check CHECK (length(TRIM(BOTH FROM title)) >= 3 AND length(TRIM(BOTH FROM title)) <= 160);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND conname = 'trust_seals_label_check') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_label_check CHECK (length(TRIM(BOTH FROM label)) >= 2 AND length(TRIM(BOTH FROM label)) <= 80);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND conname = 'trust_seals_status_check') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_status_check CHECK (status = ANY (ARRAY['active'::text, 'inactive'::text]));
  END IF;
END $$;

-- 4.4 ÍNDICES ADICIONAIS (112 índices fora de PK/UNIQUE; total na origem = 287)
CREATE INDEX IF NOT EXISTS ad_reference_collections_project_idx ON public.ad_reference_collections USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ad_reference_collections_workspace_idx ON public.ad_reference_collections USING btree (workspace_id);
CREATE INDEX IF NOT EXISTS ad_reference_items_collection_idx ON public.ad_reference_items USING btree (collection_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ad_reference_items_project_idx ON public.ad_reference_items USING btree (project_id);
CREATE UNIQUE INDEX IF NOT EXISTS ad_reference_items_unique_ad ON public.ad_reference_items USING btree (collection_id, library_id) WHERE (library_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS ad_test_creatives_plan_idx ON public.ad_test_creatives USING btree (plan_id);
CREATE INDEX IF NOT EXISTS ads_control_actions_campaign_idx ON public.ads_control_actions USING btree (campaign_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ads_control_actions_project_idx ON public.ads_control_actions USING btree (project_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS alerts_project_fingerprint_idx ON public.alerts USING btree (project_id, fingerprint);
CREATE INDEX IF NOT EXISTS alerts_project_id_created_at_idx ON public.alerts USING btree (project_id, created_at);
CREATE INDEX IF NOT EXISTS alerts_project_rule_idx ON public.alerts USING btree (project_id, rule_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_org_idx ON public.audit_events USING btree (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS automation_rules_project_idx ON public.automation_rules USING btree (project_id, trigger_type) WHERE enabled;
CREATE UNIQUE INDEX IF NOT EXISTS automation_runs_dedupe_uq ON public.automation_runs USING btree (rule_id, dedupe_key);
CREATE INDEX IF NOT EXISTS automation_runs_project_idx ON public.automation_runs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS caixa_ninja_project ON public.caixa_ninja USING btree (project_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS campaign_drafts_project_idx ON public.campaign_drafts USING btree (project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS campaign_guardrails_project_idx ON public.campaign_guardrails USING btree (project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS campaigns_project_id_created_at_idx ON public.campaigns USING btree (project_id, created_at);
CREATE INDEX IF NOT EXISTS cerebro_trechos_path ON public.cerebro_trechos USING btree (project_id, path);
CREATE INDEX IF NOT EXISTS cerebro_trechos_tsv ON public.cerebro_trechos USING gin (tsv);
CREATE INDEX IF NOT EXISTS commerce_audit_project_idx ON public.commerce_audit_events USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS creator_assets_product_idx ON public.creator_assets USING btree (project_id, product_id);
CREATE INDEX IF NOT EXISTS creator_assets_project_id_idx ON public.creator_assets USING btree (project_id);
CREATE INDEX IF NOT EXISTS creator_projects_project_id_idx ON public.creator_projects USING btree (project_id);
CREATE INDEX IF NOT EXISTS creator_renders_project_id_idx ON public.creator_renders USING btree (project_id);
CREATE INDEX IF NOT EXISTS creator_scene_jobs_project_idx ON public.creator_scene_jobs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS crm_message_templates_project_idx ON public.crm_message_templates USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS custom_funnels_project_idx ON public.custom_funnels USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS customer_interactions_customer_idx ON public.customer_interactions USING btree (customer_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS customer_interactions_project_idx ON public.customer_interactions USING btree (project_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS customers_project_email_uq ON public.customers USING btree (project_id, lower(email)) WHERE (email IS NOT NULL);
CREATE INDEX IF NOT EXISTS customers_project_id_created_at_idx ON public.customers USING btree (project_id, created_at);
CREATE INDEX IF NOT EXISTS daily_metrics_campaign_date_idx ON public.daily_metrics USING btree (campaign_id, metric_date DESC);
CREATE INDEX IF NOT EXISTS daily_metrics_project_date_idx ON public.daily_metrics USING btree (project_id, metric_date DESC);
CREATE INDEX IF NOT EXISTS distribution_posts_project_idx ON public.distribution_posts USING btree (project_id, scheduled_for);
CREATE INDEX IF NOT EXISTS experiment_results_exp_idx ON public.experiment_results USING btree (experiment_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS experiments_project_idx ON public.experiments USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS factory_image_runs_project_idx ON public.factory_image_runs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS factory_memory_items_project_idx ON public.factory_memory_items USING btree (project_id, kind);
CREATE INDEX IF NOT EXISTS idx_fila_processamento ON public.fila_publicacao_organica USING btree (status_atual, agendado_para);
CREATE INDEX IF NOT EXISTS idx_geo_demand_pais ON public.geo_demand_index USING btree (country_code);
CREATE INDEX IF NOT EXISTS idx_geo_demand_project ON public.geo_demand_index USING btree (project_id, country_code);
CREATE INDEX IF NOT EXISTS ia_ferramentas_log_project ON public.ia_ferramentas_log USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inbound_webhook_endpoints_project_idx ON public.inbound_webhook_endpoints USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inbound_webhook_events_endpoint_idx ON public.inbound_webhook_events USING btree (endpoint_id, received_at DESC);
CREATE INDEX IF NOT EXISTS inbound_webhook_events_project_idx ON public.inbound_webhook_events USING btree (project_id, received_at DESC);
CREATE INDEX IF NOT EXISTS income_opportunities_project_idx ON public.income_opportunities USING btree (project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS income_opportunities_workspace_idx ON public.income_opportunities USING btree (workspace_id);
CREATE INDEX IF NOT EXISTS infra_eventos_project ON public.infra_eventos USING btree (project_id, ocorrido_em DESC);
CREATE INDEX IF NOT EXISTS integration_audit_connection_created_idx ON public.integration_audit_logs USING btree (connection_id, created_at DESC);
CREATE INDEX IF NOT EXISTS integration_audit_project_created_idx ON public.integration_audit_logs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS integration_connections_project_provider_idx ON public.integration_connections USING btree (project_id, provider_id, status);
CREATE INDEX IF NOT EXISTS integration_oauth_states_expiry_idx ON public.integration_oauth_states USING btree (expires_at);
CREATE INDEX IF NOT EXISTS market_radar_observations_offer_idx ON public.market_radar_observations USING btree (offer_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS market_radar_offers_org_idx ON public.market_radar_offers USING btree (organization_id, last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_market_signals_offer ON public.market_signals USING btree (offer_id, criterion, collected_at DESC);
CREATE INDEX IF NOT EXISTS idx_market_signals_project ON public.market_signals USING btree (project_id, collected_at DESC);
CREATE INDEX IF NOT EXISTS media_action_logs_campaign_idx ON public.media_action_logs USING btree (provider_id, account_id, campaign_id, created_at DESC);
CREATE INDEX IF NOT EXISTS media_action_logs_project_idx ON public.media_action_logs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS media_control_rules_account_idx ON public.media_control_rules USING btree (provider_id, account_id);
CREATE INDEX IF NOT EXISTS media_control_rules_project_idx ON public.media_control_rules USING btree (project_id);
CREATE INDEX IF NOT EXISTS ninja_ai_chat_messages_owner_idx ON public.ninja_ai_chat_messages USING btree (project_id, user_id, created_at);
CREATE INDEX IF NOT EXISTS ninja_api_audit_project_idx ON public.ninja_api_audit USING btree (project_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS ninja_api_keys_project_idx ON public.ninja_api_keys USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ninja_fraud_alerts_project_status_idx ON public.ninja_fraud_alerts USING btree (project_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS ninja_security_audit_actor_idx ON public.ninja_security_audit USING btree (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ninja_security_audit_created_idx ON public.ninja_security_audit USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS offer_ideas_project_status ON public.offer_ideas USING btree (project_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS offer_plans_one_per_idea ON public.offer_plans USING btree (idea_id) WHERE (idea_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS operating_costs_project_idx ON public.operating_costs USING btree (project_id, starts_on);
CREATE INDEX IF NOT EXISTS operating_costs_workspace_idx ON public.operating_costs USING btree (workspace_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_score ON public.opportunity_scores USING btree (opportunity_score DESC);
CREATE INDEX IF NOT EXISTS idx_opportunity_scores_project ON public.opportunity_scores USING btree (project_id, opportunity_score DESC);
CREATE INDEX IF NOT EXISTS orders_campaign_id_idx ON public.orders USING btree (campaign_id);
CREATE UNIQUE INDEX IF NOT EXISTS orders_checkout_idem_unique ON public.orders USING btree (project_id, checkout_idempotency_key) WHERE (checkout_idempotency_key IS NOT NULL);
CREATE INDEX IF NOT EXISTS orders_project_id_created_at_idx ON public.orders USING btree (project_id, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS orders_provider_payment_unique ON public.orders USING btree (payment_provider, provider_payment_id) WHERE (provider_payment_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS organization_invitations_org_idx ON public.organization_invitations USING btree (organization_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS payment_webhook_events_provider_event_unique ON public.payment_webhook_events USING btree (provider, provider_event_id);
CREATE INDEX IF NOT EXISTS payment_webhook_events_status_idx ON public.payment_webhook_events USING btree (status, received_at);
CREATE INDEX IF NOT EXISTS product_analyses_candidate_idx ON public.product_analyses USING btree (candidate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS product_build_versions_build_idx ON public.product_build_versions USING btree (build_id, version DESC);
CREATE INDEX IF NOT EXISTS product_builds_project_idx ON public.product_builds USING btree (project_id, status, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS product_candidates_dedupe_uq ON public.product_candidates USING btree (project_id, dedupe_key);
CREATE INDEX IF NOT EXISTS product_candidates_project_idx ON public.product_candidates USING btree (project_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS product_research_jobs_project_idx ON public.product_research_jobs USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS product_viability_assessments_product_idx ON public.product_viability_assessments USING btree (product_id);
CREATE INDEX IF NOT EXISTS product_viability_assessments_project_idx ON public.product_viability_assessments USING btree (project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS product_viability_assessments_workspace_idx ON public.product_viability_assessments USING btree (workspace_id);
CREATE INDEX IF NOT EXISTS product_viability_history_assessment_idx ON public.product_viability_history USING btree (assessment_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS product_viability_history_project_idx ON public.product_viability_history USING btree (project_id);
CREATE INDEX IF NOT EXISTS production_briefs_project_idx ON public.production_briefs USING btree (project_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS products_project_id_created_at_idx ON public.products USING btree (project_id, created_at);
CREATE INDEX IF NOT EXISTS radar_collections_running_idx ON public.radar_collections USING btree (status) WHERE (status = 'rodando'::text);
CREATE INDEX IF NOT EXISTS radar_collections_source_started_idx ON public.radar_collections USING btree (source_id, started_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS radar_countries_iso_num_key ON public.radar_countries USING btree (iso_num) WHERE (iso_num IS NOT NULL);
CREATE INDEX IF NOT EXISTS radar_custom_dates_project_idx ON public.radar_custom_dates USING btree (project_id, date);
CREATE INDEX IF NOT EXISTS radar_dates_country_date_idx ON public.radar_dates USING btree (country_code, date);
CREATE INDEX IF NOT EXISTS radar_dates_date_idx ON public.radar_dates USING btree (date);
CREATE INDEX IF NOT EXISTS radar_signals_collected_idx ON public.radar_signals USING btree (collected_at DESC);
CREATE INDEX IF NOT EXISTS radar_signals_country_type_idx ON public.radar_signals USING btree (country_code, signal_type);
CREATE INDEX IF NOT EXISTS radar_test_plans_offer_idx ON public.radar_test_plans USING btree (offer_id);
CREATE INDEX IF NOT EXISTS radar_test_plans_project_idx ON public.radar_test_plans USING btree (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS sales_page_events_page_idx ON public.sales_page_events USING btree (page_id, created_at);
CREATE INDEX IF NOT EXISTS seo_pages_project_idx ON public.seo_pages USING btree (project_id, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS sites_project_url_uq ON public.sites USING btree (project_id, base_url);
CREATE UNIQUE INDEX IF NOT EXISTS stock_movements_order_kind_unique ON public.stock_movements USING btree (order_id, sku_id, kind) WHERE (order_id IS NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS tracking_events_project_event_uq ON public.tracking_events USING btree (project_id, event_id);
CREATE INDEX IF NOT EXISTS tracking_events_project_id_created_at_idx ON public.tracking_events USING btree (project_id, created_at);
CREATE INDEX IF NOT EXISTS tracking_events_session_id_idx ON public.tracking_events USING btree (session_id);
CREATE INDEX IF NOT EXISTS tracking_events_visitor_id_idx ON public.tracking_events USING btree (visitor_id);
