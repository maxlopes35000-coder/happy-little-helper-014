-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 07 — Triggers (80 public + 1 auth documentado)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 7.1 Triggers no schema public (80) — criação 100% idempotente, sem DROP TRIGGER

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ad_reference_collections'
      AND t.tgname = 'ad_reference_collections_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ad_reference_collections_fill BEFORE INSERT OR UPDATE ON ad_reference_collections FOR EACH ROW EXECUTE FUNCTION ad_reference_collections_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ad_reference_items'
      AND t.tgname = 'ad_reference_items_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ad_reference_items_fill BEFORE INSERT OR UPDATE ON ad_reference_items FOR EACH ROW EXECUTE FUNCTION ad_reference_items_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ad_test_creatives'
      AND t.tgname = 'atc_results' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER atc_results BEFORE INSERT OR UPDATE ON ad_test_creatives FOR EACH ROW EXECUTE FUNCTION atc_results_source();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ad_test_creatives'
      AND t.tgname = 'atc_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER atc_scope BEFORE INSERT OR UPDATE ON ad_test_creatives FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'automation_rules'
      AND t.tgname = 'audit_automation_rules' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_automation_rules AFTER INSERT OR DELETE OR UPDATE ON automation_rules FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'automation_rules'
      AND t.tgname = 'automation_rules_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER automation_rules_fill BEFORE INSERT OR UPDATE ON automation_rules FOR EACH ROW EXECUTE FUNCTION automation_rules_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'caixa_ninja'
      AND t.tgname = 'caixa_ninja_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER caixa_ninja_scope BEFORE INSERT OR UPDATE OF project_id ON caixa_ninja FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'campaign_drafts'
      AND t.tgname = 'campaign_drafts_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER campaign_drafts_fill BEFORE INSERT OR UPDATE ON campaign_drafts FOR EACH ROW EXECUTE FUNCTION campaign_drafts_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'cerebro_indice'
      AND t.tgname = 'cerebro_indice_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER cerebro_indice_scope BEFORE INSERT OR UPDATE OF project_id ON cerebro_indice FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'cerebro_trechos'
      AND t.tgname = 'cerebro_trechos_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER cerebro_trechos_scope BEFORE INSERT OR UPDATE OF project_id ON cerebro_trechos FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'creator_assets'
      AND t.tgname = 'creator_assets_check_product' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER creator_assets_check_product BEFORE INSERT OR UPDATE OF product_id, project_id ON creator_assets FOR EACH ROW EXECUTE FUNCTION creator_assets_check_product();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'crm_message_templates'
      AND t.tgname = 'crm_message_templates_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER crm_message_templates_fill BEFORE INSERT OR UPDATE ON crm_message_templates FOR EACH ROW EXECUTE FUNCTION crm_message_templates_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'custom_funnels'
      AND t.tgname = 'custom_funnels_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER custom_funnels_fill BEFORE INSERT OR UPDATE ON custom_funnels FOR EACH ROW EXECUTE FUNCTION custom_funnels_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'customer_interactions'
      AND t.tgname = 'customer_interactions_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER customer_interactions_fill BEFORE INSERT OR UPDATE ON customer_interactions FOR EACH ROW EXECUTE FUNCTION customer_interactions_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'customers'
      AND t.tgname = 'audit_customers_delete' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_customers_delete AFTER DELETE ON customers FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'customers'
      AND t.tgname = 'automation_on_customer_insert' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER automation_on_customer_insert AFTER INSERT ON customers FOR EACH ROW EXECUTE FUNCTION automation_on_customer();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'customers'
      AND t.tgname = 'automation_on_customer_stage' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER automation_on_customer_stage AFTER UPDATE OF stage ON customers FOR EACH ROW EXECUTE FUNCTION automation_on_customer();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'customers'
      AND t.tgname = 'customers_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER customers_fill BEFORE INSERT OR UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION customers_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'deliverable_kits'
      AND t.tgname = 'dk_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER dk_scope BEFORE INSERT OR UPDATE ON deliverable_kits FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'distribution_posts'
      AND t.tgname = 'distribution_posts_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER distribution_posts_fill BEFORE INSERT OR UPDATE ON distribution_posts FOR EACH ROW EXECUTE FUNCTION distribution_posts_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'experiment_results'
      AND t.tgname = 'experiment_results_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER experiment_results_fill BEFORE INSERT ON experiment_results FOR EACH ROW EXECUTE FUNCTION experiment_results_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'experiments'
      AND t.tgname = 'experiments_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER experiments_fill BEFORE INSERT OR UPDATE ON experiments FOR EACH ROW EXECUTE FUNCTION experiments_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'factory_image_runs'
      AND t.tgname = 'fir_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER fir_scope BEFORE INSERT ON factory_image_runs FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'factory_memory_items'
      AND t.tgname = 'fmi_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER fmi_scope BEFORE INSERT OR UPDATE ON factory_memory_items FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'github_brain_connections'
      AND t.tgname = 'github_brain_connections_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER github_brain_connections_scope BEFORE INSERT OR UPDATE OF project_id ON github_brain_connections FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ia_ferramentas_log'
      AND t.tgname = 'ia_ferramentas_log_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ia_ferramentas_log_scope BEFORE INSERT OR UPDATE OF project_id ON ia_ferramentas_log FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'idea_batches'
      AND t.tgname = 'ib_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ib_scope BEFORE INSERT ON idea_batches FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'idea_feedback'
      AND t.tgname = 'if_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER if_scope BEFORE INSERT ON idea_feedback FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'inbound_webhook_events'
      AND t.tgname = 'inbound_webhook_events_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER inbound_webhook_events_fill BEFORE INSERT ON inbound_webhook_events FOR EACH ROW EXECUTE FUNCTION inbound_webhook_events_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'income_opportunities'
      AND t.tgname = 'income_opportunities_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER income_opportunities_fill BEFORE INSERT OR UPDATE ON income_opportunities FOR EACH ROW EXECUTE FUNCTION income_opportunities_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'infra_estado'
      AND t.tgname = 'infra_estado_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER infra_estado_scope BEFORE INSERT OR UPDATE OF project_id ON infra_estado FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'infra_eventos'
      AND t.tgname = 'infra_eventos_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER infra_eventos_scope BEFORE INSERT OR UPDATE OF project_id ON infra_eventos FOR EACH ROW EXECUTE FUNCTION brain_fill_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'integration_connections'
      AND t.tgname = 'audit_integration_connections_change' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_integration_connections_change AFTER INSERT OR DELETE ON integration_connections FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'integration_connections'
      AND t.tgname = 'audit_integration_connections_status' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_integration_connections_status AFTER UPDATE OF status ON integration_connections FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ninja_ai_governance'
      AND t.tgname = 'sales_governance_owner' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sales_governance_owner BEFORE INSERT OR UPDATE ON ninja_ai_governance FOR EACH ROW EXECUTE FUNCTION sales_governance_owner();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ninja_api_keys'
      AND t.tgname = 'audit_ninja_api_keys' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_ninja_api_keys AFTER INSERT OR UPDATE ON ninja_api_keys FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'ninja_api_keys'
      AND t.tgname = 'ninja_api_keys_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ninja_api_keys_fill BEFORE INSERT OR UPDATE ON ninja_api_keys FOR EACH ROW EXECUTE FUNCTION ninja_api_keys_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'notification_preferences'
      AND t.tgname = 'notification_preferences_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER notification_preferences_fill BEFORE INSERT OR UPDATE ON notification_preferences FOR EACH ROW EXECUTE FUNCTION notification_preferences_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'offer_ideas'
      AND t.tgname = 'oi_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER oi_scope BEFORE INSERT OR UPDATE ON offer_ideas FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'offer_plan_versions'
      AND t.tgname = 'opv_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER opv_scope BEFORE INSERT ON offer_plan_versions FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'offer_plans'
      AND t.tgname = 'op_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER op_scope BEFORE INSERT OR UPDATE ON offer_plans FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'operating_costs'
      AND t.tgname = 'operating_costs_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER operating_costs_fill BEFORE INSERT OR UPDATE ON operating_costs FOR EACH ROW EXECUTE FUNCTION operating_costs_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'orders'
      AND t.tgname = 'automation_on_order_paid' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER automation_on_order_paid AFTER INSERT OR UPDATE OF status ON orders FOR EACH ROW EXECUTE FUNCTION automation_on_order();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'organic_groups'
      AND t.tgname = 'organic_groups_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER organic_groups_fill BEFORE INSERT OR UPDATE ON organic_groups FOR EACH ROW EXECUTE FUNCTION organic_groups_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'organization_invitations'
      AND t.tgname = 'audit_organization_invitations' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_organization_invitations AFTER INSERT OR UPDATE ON organization_invitations FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'organization_invitations'
      AND t.tgname = 'organization_invitations_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER organization_invitations_fill BEFORE INSERT OR UPDATE ON organization_invitations FOR EACH ROW EXECUTE FUNCTION organization_invitations_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'organization_members'
      AND t.tgname = 'audit_organization_members' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_organization_members AFTER INSERT OR DELETE OR UPDATE ON organization_members FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'organization_members'
      AND t.tgname = 'organization_members_guard' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER organization_members_guard BEFORE INSERT OR DELETE OR UPDATE ON organization_members FOR EACH ROW EXECUTE FUNCTION organization_members_guard();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'payment_provider_setups'
      AND t.tgname = 'payment_provider_setups_guard' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER payment_provider_setups_guard BEFORE INSERT OR UPDATE ON payment_provider_setups FOR EACH ROW EXECUTE FUNCTION payment_provider_setups_guard();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'physical_skus'
      AND t.tgname = 'physical_skus_guard' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER physical_skus_guard BEFORE UPDATE ON physical_skus FOR EACH ROW EXECUTE FUNCTION private.physical_skus_guard();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_analyses'
      AND t.tgname = 'product_analyses_server_only' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_analyses_server_only BEFORE INSERT OR UPDATE ON product_analyses FOR EACH ROW EXECUTE FUNCTION product_server_only();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_build_versions'
      AND t.tgname = 'product_build_versions_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_build_versions_fill BEFORE INSERT OR UPDATE ON product_build_versions FOR EACH ROW EXECUTE FUNCTION product_build_versions_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_builds'
      AND t.tgname = 'audit_product_builds' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_product_builds AFTER UPDATE OF status, planned_price_cents, sales_product_id, rights_basis ON product_builds FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_builds'
      AND t.tgname = 'product_builds_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_builds_fill BEFORE INSERT OR UPDATE ON product_builds FOR EACH ROW EXECUTE FUNCTION product_builds_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_candidates'
      AND t.tgname = 'product_candidates_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_candidates_fill BEFORE INSERT OR UPDATE ON product_candidates FOR EACH ROW EXECUTE FUNCTION product_candidates_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_launches'
      AND t.tgname = 'product_launches_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_launches_fill BEFORE INSERT OR UPDATE ON product_launches FOR EACH ROW EXECUTE FUNCTION product_launches_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_research_jobs'
      AND t.tgname = 'product_research_jobs_server_only' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_research_jobs_server_only BEFORE INSERT OR UPDATE ON product_research_jobs FOR EACH ROW EXECUTE FUNCTION product_server_only();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_rights_evidence'
      AND t.tgname = 'audit_product_rights_evidence' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_product_rights_evidence AFTER INSERT OR DELETE OR UPDATE ON product_rights_evidence FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_rights_evidence'
      AND t.tgname = 'product_rights_evidence_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_rights_evidence_fill BEFORE INSERT OR UPDATE ON product_rights_evidence FOR EACH ROW EXECUTE FUNCTION product_rights_evidence_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_viability_assessments'
      AND t.tgname = 'product_viability_assessments_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_viability_assessments_fill BEFORE INSERT OR UPDATE ON product_viability_assessments FOR EACH ROW EXECUTE FUNCTION product_viability_assessments_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'product_viability_assessments'
      AND t.tgname = 'product_viability_assessments_log' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER product_viability_assessments_log AFTER INSERT OR UPDATE ON product_viability_assessments FOR EACH ROW EXECUTE FUNCTION product_viability_assessments_log();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'production_briefs'
      AND t.tgname = 'pb_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER pb_fill BEFORE INSERT OR UPDATE ON production_briefs FOR EACH ROW EXECUTE FUNCTION pb_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'production_briefs'
      AND t.tgname = 'pb_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER pb_scope BEFORE INSERT OR UPDATE ON production_briefs FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'products'
      AND t.tgname = 'audit_products_delete' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_products_delete AFTER DELETE ON products FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'products'
      AND t.tgname = 'audit_products_update' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER audit_products_update AFTER UPDATE OF price_cents, cost_cents, status ON products FOR EACH ROW EXECUTE FUNCTION audit_log_change();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'radar_custom_dates'
      AND t.tgname = 'radar_custom_dates_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER radar_custom_dates_fill BEFORE INSERT OR UPDATE ON radar_custom_dates FOR EACH ROW EXECUTE FUNCTION radar_custom_dates_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'radar_risk_ceilings'
      AND t.tgname = 'radar_risk_ceilings_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER radar_risk_ceilings_fill BEFORE INSERT OR UPDATE ON radar_risk_ceilings FOR EACH ROW EXECUTE FUNCTION radar_risk_ceilings_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'radar_test_plans'
      AND t.tgname = 'radar_test_plans_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER radar_test_plans_fill BEFORE INSERT OR UPDATE ON radar_test_plans FOR EACH ROW EXECUTE FUNCTION radar_test_plans_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'sales_page_operations'
      AND t.tgname = 'sales_operations_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sales_operations_scope BEFORE INSERT OR UPDATE ON sales_page_operations FOR EACH ROW EXECUTE FUNCTION sales_page_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'sales_page_versions'
      AND t.tgname = 'sales_versions_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sales_versions_scope BEFORE INSERT OR UPDATE ON sales_page_versions FOR EACH ROW EXECUTE FUNCTION sales_page_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'seasonal_date_overrides'
      AND t.tgname = 'sdo_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sdo_scope BEFORE INSERT OR UPDATE ON seasonal_date_overrides FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'seasonal_dates'
      AND t.tgname = 'sd_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sd_scope BEFORE INSERT OR UPDATE ON seasonal_dates FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'seo_pages'
      AND t.tgname = 'sales_page_protect' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sales_page_protect BEFORE INSERT OR UPDATE ON seo_pages FOR EACH ROW EXECUTE FUNCTION sales_page_protect();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'seo_pages'
      AND t.tgname = 'sales_page_remove_public' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sales_page_remove_public AFTER DELETE ON seo_pages FOR EACH ROW EXECUTE FUNCTION sales_page_remove_public();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'seo_pages'
      AND t.tgname = 'seo_pages_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER seo_pages_fill BEFORE INSERT OR UPDATE ON seo_pages FOR EACH ROW EXECUTE FUNCTION seo_pages_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'site_search_snapshots'
      AND t.tgname = 'site_search_snapshots_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER site_search_snapshots_fill BEFORE INSERT OR UPDATE ON site_search_snapshots FOR EACH ROW EXECUTE FUNCTION site_search_snapshots_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'sites'
      AND t.tgname = 'sites_fill' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER sites_fill BEFORE INSERT OR UPDATE ON sites FOR EACH ROW EXECUTE FUNCTION sites_fill();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'taste_settings'
      AND t.tgname = 'ts_scope' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER ts_scope BEFORE INSERT OR UPDATE ON taste_settings FOR EACH ROW EXECUTE FUNCTION a19_scope();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'trust_policies'
      AND t.tgname = 'trust_policy_audit' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER trust_policy_audit BEFORE INSERT OR UPDATE ON trust_policies FOR EACH ROW EXECUTE FUNCTION private.trust_policy_audit();
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'trust_seals'
      AND t.tgname = 'trust_seal_guard' AND NOT t.tgisinternal
  ) THEN
    CREATE TRIGGER trust_seal_guard BEFORE INSERT OR UPDATE ON trust_seals FOR EACH ROW EXECUTE FUNCTION private.trust_seal_guard();
  END IF;
END $$;

-- 7.2 Trigger em auth.users (1) — MANTIDO COMENTADO POR SEGURANÇA
-- Só executar na etapa autorizada de Auth, após confirmar que public.handle_new_user()
-- existe e que o destino não possui conflito em auth.users.
-- DO $$ BEGIN
--   IF NOT EXISTS (
--     SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
--     WHERE n.nspname = 'auth' AND c.relname = 'users' AND t.tgname = 'on_auth_user_created' AND NOT t.tgisinternal
--   ) THEN
--     CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
--   END IF;
-- END $$;
