-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 05 — Chaves Estrangeiras (250 FKs: 240 public + 10 auth.users)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 5.1 FKs dentro do schema public (240)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_customer_id_fkey') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_offer_id_fkey') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_project_id_fkey') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.abandoned_carts'::regclass AND conname = 'abandoned_carts_recovered_order_id_fkey') THEN
    ALTER TABLE public.abandoned_carts ADD CONSTRAINT abandoned_carts_recovered_order_id_fkey FOREIGN KEY (recovered_order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_collections'::regclass AND conname = 'ad_reference_collections_project_id_fkey') THEN
    ALTER TABLE public.ad_reference_collections ADD CONSTRAINT ad_reference_collections_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_collections'::regclass AND conname = 'ad_reference_collections_workspace_id_fkey') THEN
    ALTER TABLE public.ad_reference_collections ADD CONSTRAINT ad_reference_collections_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_collection_id_fkey') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_collection_id_fkey FOREIGN KEY (collection_id) REFERENCES ad_reference_collections(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_project_id_fkey') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_reference_items'::regclass AND conname = 'ad_reference_items_workspace_id_fkey') THEN
    ALTER TABLE public.ad_reference_items ADD CONSTRAINT ad_reference_items_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_plan_id_fkey') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES offer_plans(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_project_id_fkey') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ad_test_creatives'::regclass AND conname = 'ad_test_creatives_workspace_id_fkey') THEN
    ALTER TABLE public.ad_test_creatives ADD CONSTRAINT ad_test_creatives_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ads_control_actions'::regclass AND conname = 'ads_control_actions_campaign_id_fkey') THEN
    ALTER TABLE public.ads_control_actions ADD CONSTRAINT ads_control_actions_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ads_control_actions'::regclass AND conname = 'ads_control_actions_project_id_fkey') THEN
    ALTER TABLE public.ads_control_actions ADD CONSTRAINT ads_control_actions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_affiliate_id_fkey') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_affiliate_id_fkey FOREIGN KEY (affiliate_id) REFERENCES affiliate_partners(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_order_id_fkey') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_conversions'::regclass AND conname = 'affiliate_conversions_project_id_fkey') THEN
    ALTER TABLE public.affiliate_conversions ADD CONSTRAINT affiliate_conversions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_customer_id_fkey') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.affiliate_partners'::regclass AND conname = 'affiliate_partners_project_id_fkey') THEN
    ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.alerts'::regclass AND conname = 'alerts_project_id_fkey') THEN
    ALTER TABLE public.alerts ADD CONSTRAINT alerts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_rules'::regclass AND conname = 'automation_rules_project_id_fkey') THEN
    ALTER TABLE public.automation_rules ADD CONSTRAINT automation_rules_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND conname = 'automation_runs_customer_id_fkey') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND conname = 'automation_runs_order_id_fkey') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND conname = 'automation_runs_project_id_fkey') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.automation_runs'::regclass AND conname = 'automation_runs_rule_id_fkey') THEN
    ALTER TABLE public.automation_runs ADD CONSTRAINT automation_runs_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES automation_rules(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.caixa_ninja'::regclass AND conname = 'caixa_ninja_project_id_fkey') THEN
    ALTER TABLE public.caixa_ninja ADD CONSTRAINT caixa_ninja_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_product_id_fkey') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_drafts'::regclass AND conname = 'campaign_drafts_project_id_fkey') THEN
    ALTER TABLE public.campaign_drafts ADD CONSTRAINT campaign_drafts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_campaign_id_fkey') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaign_guardrails'::regclass AND conname = 'campaign_guardrails_project_id_fkey') THEN
    ALTER TABLE public.campaign_guardrails ADD CONSTRAINT campaign_guardrails_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.campaigns'::regclass AND conname = 'campaigns_project_id_fkey') THEN
    ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_indice'::regclass AND conname = 'cerebro_indice_project_id_fkey') THEN
    ALTER TABLE public.cerebro_indice ADD CONSTRAINT cerebro_indice_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.cerebro_trechos'::regclass AND conname = 'cerebro_trechos_project_id_fkey') THEN
    ALTER TABLE public.cerebro_trechos ADD CONSTRAINT cerebro_trechos_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_offer_id_fkey') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_project_id_fkey') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_offer_steps'::regclass AND conname = 'checkout_offer_steps_target_offer_id_fkey') THEN
    ALTER TABLE public.checkout_offer_steps ADD CONSTRAINT checkout_offer_steps_target_offer_id_fkey FOREIGN KEY (target_offer_id) REFERENCES offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND conname = 'checkout_sessions_offer_id_fkey') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND conname = 'checkout_sessions_order_id_fkey') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.checkout_sessions'::regclass AND conname = 'checkout_sessions_project_id_fkey') THEN
    ALTER TABLE public.checkout_sessions ADD CONSTRAINT checkout_sessions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_audit_events'::regclass AND conname = 'commerce_audit_events_project_id_fkey') THEN
    ALTER TABLE public.commerce_audit_events ADD CONSTRAINT commerce_audit_events_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commerce_settings'::regclass AND conname = 'commerce_settings_project_id_fkey') THEN
    ALTER TABLE public.commerce_settings ADD CONSTRAINT commerce_settings_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_creator_project_id_fkey') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_creator_project_id_fkey FOREIGN KEY (creator_project_id) REFERENCES creator_projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_product_id_fkey') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_assets'::regclass AND conname = 'creator_assets_project_id_fkey') THEN
    ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_projects'::regclass AND conname = 'creator_projects_project_id_fkey') THEN
    ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_renders'::regclass AND conname = 'creator_renders_creator_project_id_fkey') THEN
    ALTER TABLE public.creator_renders ADD CONSTRAINT creator_renders_creator_project_id_fkey FOREIGN KEY (creator_project_id) REFERENCES creator_projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_renders'::regclass AND conname = 'creator_renders_project_id_fkey') THEN
    ALTER TABLE public.creator_renders ADD CONSTRAINT creator_renders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_asset_id_fkey') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES creator_assets(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.creator_scene_jobs'::regclass AND conname = 'creator_scene_jobs_project_id_fkey') THEN
    ALTER TABLE public.creator_scene_jobs ADD CONSTRAINT creator_scene_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.crm_message_templates'::regclass AND conname = 'crm_message_templates_project_id_fkey') THEN
    ALTER TABLE public.crm_message_templates ADD CONSTRAINT crm_message_templates_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.custom_funnels'::regclass AND conname = 'custom_funnels_project_id_fkey') THEN
    ALTER TABLE public.custom_funnels ADD CONSTRAINT custom_funnels_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_interactions'::regclass AND conname = 'customer_interactions_customer_id_fkey') THEN
    ALTER TABLE public.customer_interactions ADD CONSTRAINT customer_interactions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_interactions'::regclass AND conname = 'customer_interactions_project_id_fkey') THEN
    ALTER TABLE public.customer_interactions ADD CONSTRAINT customer_interactions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_customer_id_fkey') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_order_id_fkey') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_product_id_fkey') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_project_id_fkey') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_memberships'::regclass AND conname = 'customer_memberships_subscription_id_fkey') THEN
    ALTER TABLE public.customer_memberships ADD CONSTRAINT customer_memberships_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES customer_subscriptions(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_customer_id_fkey') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_offer_id_fkey') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customer_subscriptions'::regclass AND conname = 'customer_subscriptions_project_id_fkey') THEN
    ALTER TABLE public.customer_subscriptions ADD CONSTRAINT customer_subscriptions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.customers'::regclass AND conname = 'customers_project_id_fkey') THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.daily_metrics'::regclass AND conname = 'daily_metrics_campaign_id_fkey') THEN
    ALTER TABLE public.daily_metrics ADD CONSTRAINT daily_metrics_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.daily_metrics'::regclass AND conname = 'daily_metrics_project_id_fkey') THEN
    ALTER TABLE public.daily_metrics ADD CONSTRAINT daily_metrics_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.deliverable_kits'::regclass AND conname = 'deliverable_kits_plan_id_fkey') THEN
    ALTER TABLE public.deliverable_kits ADD CONSTRAINT deliverable_kits_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES offer_plans(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.deliverable_kits'::regclass AND conname = 'deliverable_kits_project_id_fkey') THEN
    ALTER TABLE public.deliverable_kits ADD CONSTRAINT deliverable_kits_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.deliverable_kits'::regclass AND conname = 'deliverable_kits_workspace_id_fkey') THEN
    ALTER TABLE public.deliverable_kits ADD CONSTRAINT deliverable_kits_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_creator_asset_id_fkey') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_creator_asset_id_fkey FOREIGN KEY (creator_asset_id) REFERENCES creator_assets(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_organic_group_id_fkey') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_organic_group_id_fkey FOREIGN KEY (organic_group_id) REFERENCES organic_groups(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.distribution_posts'::regclass AND conname = 'distribution_posts_project_id_fkey') THEN
    ALTER TABLE public.distribution_posts ADD CONSTRAINT distribution_posts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_experiment_id_fkey') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_experiment_id_fkey FOREIGN KEY (experiment_id) REFERENCES experiments(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiment_results'::regclass AND conname = 'experiment_results_project_id_fkey') THEN
    ALTER TABLE public.experiment_results ADD CONSTRAINT experiment_results_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_campaign_a_id_fkey') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_campaign_a_id_fkey FOREIGN KEY (campaign_a_id) REFERENCES campaigns(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_campaign_b_id_fkey') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_campaign_b_id_fkey FOREIGN KEY (campaign_b_id) REFERENCES campaigns(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.experiments'::regclass AND conname = 'experiments_project_id_fkey') THEN
    ALTER TABLE public.experiments ADD CONSTRAINT experiments_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_asset_id_fkey') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES creator_assets(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_brief_id_fkey') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_brief_id_fkey FOREIGN KEY (brief_id) REFERENCES production_briefs(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_parent_id_fkey') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES factory_image_runs(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_project_id_fkey') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_image_runs'::regclass AND conname = 'factory_image_runs_workspace_id_fkey') THEN
    ALTER TABLE public.factory_image_runs ADD CONSTRAINT factory_image_runs_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_product_id_fkey') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_project_id_fkey') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.factory_memory_items'::regclass AND conname = 'factory_memory_items_workspace_id_fkey') THEN
    ALTER TABLE public.factory_memory_items ADD CONSTRAINT factory_memory_items_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND conname = 'fila_publicacao_organica_conta_conectada_id_fkey') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_conta_conectada_id_fkey FOREIGN KEY (conta_conectada_id) REFERENCES integration_connections(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND conname = 'fila_publicacao_organica_project_id_fkey') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND conname = 'fila_publicacao_organica_workspace_id_fkey') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fx_rates'::regclass AND conname = 'fx_rates_project_id_fkey') THEN
    ALTER TABLE public.fx_rates ADD CONSTRAINT fx_rates_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.geo_demand_index'::regclass AND conname = 'geo_demand_index_offer_id_fkey') THEN
    ALTER TABLE public.geo_demand_index ADD CONSTRAINT geo_demand_index_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES market_radar_offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.geo_demand_index'::regclass AND conname = 'geo_demand_index_organization_id_fkey') THEN
    ALTER TABLE public.geo_demand_index ADD CONSTRAINT geo_demand_index_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.geo_demand_index'::regclass AND conname = 'geo_demand_index_project_id_fkey') THEN
    ALTER TABLE public.geo_demand_index ADD CONSTRAINT geo_demand_index_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_connections'::regclass AND conname = 'github_brain_connections_project_id_fkey') THEN
    ALTER TABLE public.github_brain_connections ADD CONSTRAINT github_brain_connections_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.github_brain_secrets'::regclass AND conname = 'github_brain_secrets_project_id_fkey') THEN
    ALTER TABLE public.github_brain_secrets ADD CONSTRAINT github_brain_secrets_project_id_fkey FOREIGN KEY (project_id) REFERENCES github_brain_connections(project_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ia_ferramentas_log'::regclass AND conname = 'ia_ferramentas_log_project_id_fkey') THEN
    ALTER TABLE public.ia_ferramentas_log ADD CONSTRAINT ia_ferramentas_log_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_batches'::regclass AND conname = 'idea_batches_project_id_fkey') THEN
    ALTER TABLE public.idea_batches ADD CONSTRAINT idea_batches_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_batches'::regclass AND conname = 'idea_batches_workspace_id_fkey') THEN
    ALTER TABLE public.idea_batches ADD CONSTRAINT idea_batches_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_feedback'::regclass AND conname = 'idea_feedback_idea_id_fkey') THEN
    ALTER TABLE public.idea_feedback ADD CONSTRAINT idea_feedback_idea_id_fkey FOREIGN KEY (idea_id) REFERENCES offer_ideas(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_feedback'::regclass AND conname = 'idea_feedback_project_id_fkey') THEN
    ALTER TABLE public.idea_feedback ADD CONSTRAINT idea_feedback_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.idea_feedback'::regclass AND conname = 'idea_feedback_workspace_id_fkey') THEN
    ALTER TABLE public.idea_feedback ADD CONSTRAINT idea_feedback_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_endpoints'::regclass AND conname = 'inbound_webhook_endpoints_project_id_fkey') THEN
    ALTER TABLE public.inbound_webhook_endpoints ADD CONSTRAINT inbound_webhook_endpoints_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_events'::regclass AND conname = 'inbound_webhook_events_endpoint_id_fkey') THEN
    ALTER TABLE public.inbound_webhook_events ADD CONSTRAINT inbound_webhook_events_endpoint_id_fkey FOREIGN KEY (endpoint_id) REFERENCES inbound_webhook_endpoints(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_events'::regclass AND conname = 'inbound_webhook_events_project_id_fkey') THEN
    ALTER TABLE public.inbound_webhook_events ADD CONSTRAINT inbound_webhook_events_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.inbound_webhook_secrets'::regclass AND conname = 'inbound_webhook_secrets_endpoint_id_fkey') THEN
    ALTER TABLE public.inbound_webhook_secrets ADD CONSTRAINT inbound_webhook_secrets_endpoint_id_fkey FOREIGN KEY (endpoint_id) REFERENCES inbound_webhook_endpoints(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_project_id_fkey') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.income_opportunities'::regclass AND conname = 'income_opportunities_workspace_id_fkey') THEN
    ALTER TABLE public.income_opportunities ADD CONSTRAINT income_opportunities_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_estado'::regclass AND conname = 'infra_estado_project_id_fkey') THEN
    ALTER TABLE public.infra_estado ADD CONSTRAINT infra_estado_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.infra_eventos'::regclass AND conname = 'infra_eventos_project_id_fkey') THEN
    ALTER TABLE public.infra_eventos ADD CONSTRAINT infra_eventos_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND conname = 'integration_audit_logs_connection_id_fkey') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES integration_connections(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND conname = 'integration_audit_logs_organization_id_fkey') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND conname = 'integration_audit_logs_project_id_fkey') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_organization_id_fkey') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_project_id_fkey') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_oauth_states'::regclass AND conname = 'integration_oauth_states_project_id_fkey') THEN
    ALTER TABLE public.integration_oauth_states ADD CONSTRAINT integration_oauth_states_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integrations'::regclass AND conname = 'integrations_project_id_fkey') THEN
    ALTER TABLE public.integrations ADD CONSTRAINT integrations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_observations'::regclass AND conname = 'market_radar_observations_offer_id_fkey') THEN
    ALTER TABLE public.market_radar_observations ADD CONSTRAINT market_radar_observations_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES market_radar_offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_project_id_fkey') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_radar_offers'::regclass AND conname = 'market_radar_offers_saved_product_id_fkey') THEN
    ALTER TABLE public.market_radar_offers ADD CONSTRAINT market_radar_offers_saved_product_id_fkey FOREIGN KEY (saved_product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_offer_id_fkey') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES market_radar_offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_organization_id_fkey') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.market_signals'::regclass AND conname = 'market_signals_project_id_fkey') THEN
    ALTER TABLE public.market_signals ADD CONSTRAINT market_signals_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_action_logs'::regclass AND conname = 'media_action_logs_connection_id_fkey') THEN
    ALTER TABLE public.media_action_logs ADD CONSTRAINT media_action_logs_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES integration_connections(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_action_logs'::regclass AND conname = 'media_action_logs_project_id_fkey') THEN
    ALTER TABLE public.media_action_logs ADD CONSTRAINT media_action_logs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_control_rules'::regclass AND conname = 'media_control_rules_connection_id_fkey') THEN
    ALTER TABLE public.media_control_rules ADD CONSTRAINT media_control_rules_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES integration_connections(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.media_control_rules'::regclass AND conname = 'media_control_rules_project_id_fkey') THEN
    ALTER TABLE public.media_control_rules ADD CONSTRAINT media_control_rules_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_audit'::regclass AND conname = 'ninja_ai_audit_project_id_fkey') THEN
    ALTER TABLE public.ninja_ai_audit ADD CONSTRAINT ninja_ai_audit_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_chat_messages'::regclass AND conname = 'ninja_ai_chat_messages_project_id_fkey') THEN
    ALTER TABLE public.ninja_ai_chat_messages ADD CONSTRAINT ninja_ai_chat_messages_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_governance'::regclass AND conname = 'ninja_ai_governance_project_id_fkey') THEN
    ALTER TABLE public.ninja_ai_governance ADD CONSTRAINT ninja_ai_governance_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_usage'::regclass AND conname = 'ninja_ai_usage_project_id_fkey') THEN
    ALTER TABLE public.ninja_ai_usage ADD CONSTRAINT ninja_ai_usage_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_audit'::regclass AND conname = 'ninja_api_audit_api_key_id_fkey') THEN
    ALTER TABLE public.ninja_api_audit ADD CONSTRAINT ninja_api_audit_api_key_id_fkey FOREIGN KEY (api_key_id) REFERENCES ninja_api_keys(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_audit'::regclass AND conname = 'ninja_api_audit_project_id_fkey') THEN
    ALTER TABLE public.ninja_api_audit ADD CONSTRAINT ninja_api_audit_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_idempotency'::regclass AND conname = 'ninja_api_idempotency_project_id_fkey') THEN
    ALTER TABLE public.ninja_api_idempotency ADD CONSTRAINT ninja_api_idempotency_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_api_keys'::regclass AND conname = 'ninja_api_keys_project_id_fkey') THEN
    ALTER TABLE public.ninja_api_keys ADD CONSTRAINT ninja_api_keys_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_autopilot_audit'::regclass AND conname = 'ninja_autopilot_audit_project_id_fkey') THEN
    ALTER TABLE public.ninja_autopilot_audit ADD CONSTRAINT ninja_autopilot_audit_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_fraud_alerts'::regclass AND conname = 'ninja_fraud_alerts_project_id_fkey') THEN
    ALTER TABLE public.ninja_fraud_alerts ADD CONSTRAINT ninja_fraud_alerts_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_security_audit'::regclass AND conname = 'ninja_security_audit_project_id_fkey') THEN
    ALTER TABLE public.ninja_security_audit ADD CONSTRAINT ninja_security_audit_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.notification_preferences'::regclass AND conname = 'notification_preferences_project_id_fkey') THEN
    ALTER TABLE public.notification_preferences ADD CONSTRAINT notification_preferences_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_batch_id_fkey') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES idea_batches(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_project_id_fkey') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_ideas'::regclass AND conname = 'offer_ideas_workspace_id_fkey') THEN
    ALTER TABLE public.offer_ideas ADD CONSTRAINT offer_ideas_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plan_versions'::regclass AND conname = 'offer_plan_versions_plan_id_fkey') THEN
    ALTER TABLE public.offer_plan_versions ADD CONSTRAINT offer_plan_versions_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES offer_plans(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plan_versions'::regclass AND conname = 'offer_plan_versions_project_id_fkey') THEN
    ALTER TABLE public.offer_plan_versions ADD CONSTRAINT offer_plan_versions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plan_versions'::regclass AND conname = 'offer_plan_versions_workspace_id_fkey') THEN
    ALTER TABLE public.offer_plan_versions ADD CONSTRAINT offer_plan_versions_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND conname = 'offer_plans_idea_id_fkey') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_idea_id_fkey FOREIGN KEY (idea_id) REFERENCES offer_ideas(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND conname = 'offer_plans_project_id_fkey') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offer_plans'::regclass AND conname = 'offer_plans_workspace_id_fkey') THEN
    ALTER TABLE public.offer_plans ADD CONSTRAINT offer_plans_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_product_id_fkey') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.offers'::regclass AND conname = 'offers_project_id_fkey') THEN
    ALTER TABLE public.offers ADD CONSTRAINT offers_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.onboarding_progress'::regclass AND conname = 'onboarding_progress_user_id_fkey') THEN
    ALTER TABLE public.onboarding_progress ADD CONSTRAINT onboarding_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_project_id_fkey') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.operating_costs'::regclass AND conname = 'operating_costs_workspace_id_fkey') THEN
    ALTER TABLE public.operating_costs ADD CONSTRAINT operating_costs_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_score_weights'::regclass AND conname = 'opportunity_score_weights_organization_id_fkey') THEN
    ALTER TABLE public.opportunity_score_weights ADD CONSTRAINT opportunity_score_weights_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND conname = 'opportunity_scores_offer_id_fkey') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES market_radar_offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND conname = 'opportunity_scores_organization_id_fkey') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.opportunity_scores'::regclass AND conname = 'opportunity_scores_project_id_fkey') THEN
    ALTER TABLE public.opportunity_scores ADD CONSTRAINT opportunity_scores_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_campaign_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_customer_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_offer_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_parent_order_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_parent_order_id_fkey FOREIGN KEY (parent_order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_product_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_project_id_fkey') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.orders'::regclass AND conname = 'orders_sku_fk') THEN
    ALTER TABLE public.orders ADD CONSTRAINT orders_sku_fk FOREIGN KEY (sku_id) REFERENCES physical_skus(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organic_groups'::regclass AND conname = 'organic_groups_project_id_fkey') THEN
    ALTER TABLE public.organic_groups ADD CONSTRAINT organic_groups_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_invitations'::regclass AND conname = 'organization_invitations_organization_id_fkey') THEN
    ALTER TABLE public.organization_invitations ADD CONSTRAINT organization_invitations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_members'::regclass AND conname = 'organization_members_organization_id_fkey') THEN
    ALTER TABLE public.organization_members ADD CONSTRAINT organization_members_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.payment_provider_setups'::regclass AND conname = 'payment_provider_setups_project_id_fkey') THEN
    ALTER TABLE public.payment_provider_setups ADD CONSTRAINT payment_provider_setups_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_product_id_fkey') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.physical_skus'::regclass AND conname = 'physical_skus_project_id_fkey') THEN
    ALTER TABLE public.physical_skus ADD CONSTRAINT physical_skus_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.plugin_permissions'::regclass AND conname = 'plugin_permissions_organization_id_fkey') THEN
    ALTER TABLE public.plugin_permissions ADD CONSTRAINT plugin_permissions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.plugin_permissions'::regclass AND conname = 'plugin_permissions_project_id_fkey') THEN
    ALTER TABLE public.plugin_permissions ADD CONSTRAINT plugin_permissions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_analyses'::regclass AND conname = 'product_analyses_candidate_id_fkey') THEN
    ALTER TABLE public.product_analyses ADD CONSTRAINT product_analyses_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES product_candidates(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_analyses'::regclass AND conname = 'product_analyses_project_id_fkey') THEN
    ALTER TABLE public.product_analyses ADD CONSTRAINT product_analyses_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_build_id_fkey') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_build_id_fkey FOREIGN KEY (build_id) REFERENCES product_builds(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_build_versions'::regclass AND conname = 'product_build_versions_project_id_fkey') THEN
    ALTER TABLE public.product_build_versions ADD CONSTRAINT product_build_versions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_candidate_id_fkey') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES product_candidates(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_project_id_fkey') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_builds'::regclass AND conname = 'product_builds_sales_product_id_fkey') THEN
    ALTER TABLE public.product_builds ADD CONSTRAINT product_builds_sales_product_id_fkey FOREIGN KEY (sales_product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_project_id_fkey') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_radar_offer_id_fkey') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_radar_offer_id_fkey FOREIGN KEY (radar_offer_id) REFERENCES market_radar_offers(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_candidates'::regclass AND conname = 'product_candidates_research_job_id_fkey') THEN
    ALTER TABLE public.product_candidates ADD CONSTRAINT product_candidates_research_job_id_fkey FOREIGN KEY (research_job_id) REFERENCES product_research_jobs(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_launches'::regclass AND conname = 'product_launches_build_id_fkey') THEN
    ALTER TABLE public.product_launches ADD CONSTRAINT product_launches_build_id_fkey FOREIGN KEY (build_id) REFERENCES product_builds(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_launches'::regclass AND conname = 'product_launches_campaign_draft_id_fkey') THEN
    ALTER TABLE public.product_launches ADD CONSTRAINT product_launches_campaign_draft_id_fkey FOREIGN KEY (campaign_draft_id) REFERENCES campaign_drafts(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_launches'::regclass AND conname = 'product_launches_project_id_fkey') THEN
    ALTER TABLE public.product_launches ADD CONSTRAINT product_launches_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_research_jobs'::regclass AND conname = 'product_research_jobs_project_id_fkey') THEN
    ALTER TABLE public.product_research_jobs ADD CONSTRAINT product_research_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_candidate_id_fkey') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES product_candidates(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_rights_evidence'::regclass AND conname = 'product_rights_evidence_project_id_fkey') THEN
    ALTER TABLE public.product_rights_evidence ADD CONSTRAINT product_rights_evidence_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_product_id_fkey') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_project_id_fkey') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_assessments'::regclass AND conname = 'product_viability_assessments_workspace_id_fkey') THEN
    ALTER TABLE public.product_viability_assessments ADD CONSTRAINT product_viability_assessments_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_history'::regclass AND conname = 'product_viability_history_assessment_id_fkey') THEN
    ALTER TABLE public.product_viability_history ADD CONSTRAINT product_viability_history_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES product_viability_assessments(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.product_viability_history'::regclass AND conname = 'product_viability_history_project_id_fkey') THEN
    ALTER TABLE public.product_viability_history ADD CONSTRAINT product_viability_history_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND conname = 'production_briefs_product_id_fkey') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND conname = 'production_briefs_project_id_fkey') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.production_briefs'::regclass AND conname = 'production_briefs_workspace_id_fkey') THEN
    ALTER TABLE public.production_briefs ADD CONSTRAINT production_briefs_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.products'::regclass AND conname = 'products_project_id_fkey') THEN
    ALTER TABLE public.products ADD CONSTRAINT products_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.projects'::regclass AND conname = 'projects_organization_id_fkey') THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.projects'::regclass AND conname = 'projects_workspace_id_fkey') THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_collections'::regclass AND conname = 'radar_collections_source_id_fkey') THEN
    ALTER TABLE public.radar_collections ADD CONSTRAINT radar_collections_source_id_fkey FOREIGN KEY (source_id) REFERENCES radar_sources(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_custom_dates'::regclass AND conname = 'radar_custom_dates_country_code_fkey') THEN
    ALTER TABLE public.radar_custom_dates ADD CONSTRAINT radar_custom_dates_country_code_fkey FOREIGN KEY (country_code) REFERENCES radar_countries(iso2);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_custom_dates'::regclass AND conname = 'radar_custom_dates_project_id_fkey') THEN
    ALTER TABLE public.radar_custom_dates ADD CONSTRAINT radar_custom_dates_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_custom_dates'::regclass AND conname = 'radar_custom_dates_workspace_id_fkey') THEN
    ALTER TABLE public.radar_custom_dates ADD CONSTRAINT radar_custom_dates_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_dates'::regclass AND conname = 'radar_dates_country_code_fkey') THEN
    ALTER TABLE public.radar_dates ADD CONSTRAINT radar_dates_country_code_fkey FOREIGN KEY (country_code) REFERENCES radar_countries(iso2);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_dates'::regclass AND conname = 'radar_dates_source_id_fkey') THEN
    ALTER TABLE public.radar_dates ADD CONSTRAINT radar_dates_source_id_fkey FOREIGN KEY (source_id) REFERENCES radar_sources(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_project_id_fkey') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_risk_ceilings'::regclass AND conname = 'radar_risk_ceilings_workspace_id_fkey') THEN
    ALTER TABLE public.radar_risk_ceilings ADD CONSTRAINT radar_risk_ceilings_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_country_code_fkey') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_country_code_fkey FOREIGN KEY (country_code) REFERENCES radar_countries(iso2);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_signals'::regclass AND conname = 'radar_signals_source_id_fkey') THEN
    ALTER TABLE public.radar_signals ADD CONSTRAINT radar_signals_source_id_fkey FOREIGN KEY (source_id) REFERENCES radar_sources(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_offer_id_fkey') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES market_radar_offers(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_project_id_fkey') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.radar_test_plans'::regclass AND conname = 'radar_test_plans_workspace_id_fkey') THEN
    ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_events'::regclass AND conname = 'sales_page_events_page_id_fkey') THEN
    ALTER TABLE public.sales_page_events ADD CONSTRAINT sales_page_events_page_id_fkey FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_events'::regclass AND conname = 'sales_page_events_project_id_fkey') THEN
    ALTER TABLE public.sales_page_events ADD CONSTRAINT sales_page_events_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_events'::regclass AND conname = 'sales_page_events_workspace_id_fkey') THEN
    ALTER TABLE public.sales_page_events ADD CONSTRAINT sales_page_events_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_operations'::regclass AND conname = 'sales_page_operations_page_id_fkey') THEN
    ALTER TABLE public.sales_page_operations ADD CONSTRAINT sales_page_operations_page_id_fkey FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_operations'::regclass AND conname = 'sales_page_operations_project_id_fkey') THEN
    ALTER TABLE public.sales_page_operations ADD CONSTRAINT sales_page_operations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_operations'::regclass AND conname = 'sales_page_operations_workspace_id_fkey') THEN
    ALTER TABLE public.sales_page_operations ADD CONSTRAINT sales_page_operations_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_versions'::regclass AND conname = 'sales_page_versions_page_id_fkey') THEN
    ALTER TABLE public.sales_page_versions ADD CONSTRAINT sales_page_versions_page_id_fkey FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_versions'::regclass AND conname = 'sales_page_versions_project_id_fkey') THEN
    ALTER TABLE public.sales_page_versions ADD CONSTRAINT sales_page_versions_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sales_page_versions'::regclass AND conname = 'sales_page_versions_workspace_id_fkey') THEN
    ALTER TABLE public.sales_page_versions ADD CONSTRAINT sales_page_versions_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_date_overrides'::regclass AND conname = 'seasonal_date_overrides_project_id_fkey') THEN
    ALTER TABLE public.seasonal_date_overrides ADD CONSTRAINT seasonal_date_overrides_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_date_overrides'::regclass AND conname = 'seasonal_date_overrides_workspace_id_fkey') THEN
    ALTER TABLE public.seasonal_date_overrides ADD CONSTRAINT seasonal_date_overrides_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_project_id_fkey') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seasonal_dates'::regclass AND conname = 'seasonal_dates_workspace_id_fkey') THEN
    ALTER TABLE public.seasonal_dates ADD CONSTRAINT seasonal_dates_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_product_id_fkey') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_project_id_fkey') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.seo_pages'::regclass AND conname = 'seo_pages_workspace_id_fkey') THEN
    ALTER TABLE public.seo_pages ADD CONSTRAINT seo_pages_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.shipping_rules'::regclass AND conname = 'shipping_rules_project_id_fkey') THEN
    ALTER TABLE public.shipping_rules ADD CONSTRAINT shipping_rules_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.site_search_snapshots'::regclass AND conname = 'site_search_snapshots_project_id_fkey') THEN
    ALTER TABLE public.site_search_snapshots ADD CONSTRAINT site_search_snapshots_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.site_search_snapshots'::regclass AND conname = 'site_search_snapshots_site_id_fkey') THEN
    ALTER TABLE public.site_search_snapshots ADD CONSTRAINT site_search_snapshots_site_id_fkey FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.sites'::regclass AND conname = 'sites_project_id_fkey') THEN
    ALTER TABLE public.sites ADD CONSTRAINT sites_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND conname = 'stock_movements_order_id_fkey') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND conname = 'stock_movements_project_id_fkey') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.stock_movements'::regclass AND conname = 'stock_movements_sku_id_fkey') THEN
    ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_sku_id_fkey FOREIGN KEY (sku_id) REFERENCES physical_skus(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.taste_settings'::regclass AND conname = 'taste_settings_project_id_fkey') THEN
    ALTER TABLE public.taste_settings ADD CONSTRAINT taste_settings_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.taste_settings'::regclass AND conname = 'taste_settings_workspace_id_fkey') THEN
    ALTER TABLE public.taste_settings ADD CONSTRAINT taste_settings_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES workspaces(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tax_rules'::regclass AND conname = 'tax_rules_project_id_fkey') THEN
    ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.tracking_events'::regclass AND conname = 'tracking_events_project_id_fkey') THEN
    ALTER TABLE public.tracking_events ADD CONSTRAINT tracking_events_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_policies'::regclass AND conname = 'trust_policies_project_id_fkey') THEN
    ALTER TABLE public.trust_policies ADD CONSTRAINT trust_policies_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND conname = 'trust_seals_policy_id_fkey') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_policy_id_fkey FOREIGN KEY (policy_id) REFERENCES trust_policies(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND conname = 'trust_seals_product_id_fkey') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.trust_seals'::regclass AND conname = 'trust_seals_project_id_fkey') THEN
    ALTER TABLE public.trust_seals ADD CONSTRAINT trust_seals_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.workspaces'::regclass AND conname = 'workspaces_organization_id_fkey') THEN
    ALTER TABLE public.workspaces ADD CONSTRAINT workspaces_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 5.2 FKs referenciando auth.users (10)
-- ATENÇÃO: exige que o UUID do usuário em auth.users seja preservado antes da carga de dados.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.fila_publicacao_organica'::regclass AND conname = 'fila_publicacao_organica_criado_por_fkey') THEN
    ALTER TABLE public.fila_publicacao_organica ADD CONSTRAINT fila_publicacao_organica_criado_por_fkey FOREIGN KEY (criado_por) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_audit_logs'::regclass AND conname = 'integration_audit_logs_actor_user_id_fkey') THEN
    ALTER TABLE public.integration_audit_logs ADD CONSTRAINT integration_audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_connections'::regclass AND conname = 'integration_connections_created_by_fkey') THEN
    ALTER TABLE public.integration_connections ADD CONSTRAINT integration_connections_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.integration_oauth_states'::regclass AND conname = 'integration_oauth_states_user_id_fkey') THEN
    ALTER TABLE public.integration_oauth_states ADD CONSTRAINT integration_oauth_states_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_ai_audit'::regclass AND conname = 'ninja_ai_audit_user_id_fkey') THEN
    ALTER TABLE public.ninja_ai_audit ADD CONSTRAINT ninja_ai_audit_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.ninja_autopilot_audit'::regclass AND conname = 'ninja_autopilot_audit_authorized_by_fkey') THEN
    ALTER TABLE public.ninja_autopilot_audit ADD CONSTRAINT ninja_autopilot_audit_authorized_by_fkey FOREIGN KEY (authorized_by) REFERENCES auth.users(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organization_members'::regclass AND conname = 'organization_members_user_id_fkey') THEN
    ALTER TABLE public.organization_members ADD CONSTRAINT organization_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.organizations'::regclass AND conname = 'organizations_owner_id_fkey') THEN
    ALTER TABLE public.organizations ADD CONSTRAINT organizations_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.plugin_permissions'::regclass AND conname = 'plugin_permissions_updated_by_fkey') THEN
    ALTER TABLE public.plugin_permissions ADD CONSTRAINT plugin_permissions_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_id_fkey') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
