# 01 — Inventário Completo da Origem e Comparação com o Destino (`piyqajwbrhewxisgkzgg`)

**Data da leitura somente-leitura da origem:** 2026-11-30 UTC  
**Fonte da origem:** Catálogo PostgreSQL ao vivo do Lovable Cloud (consulta `SELECT` somente leitura).  
**Fonte do destino:** Resumo informado pelo dono na sessão anterior (29/11/2026) — o conector externo não é habilitável enquanto o Lovable Cloud está ativo, portanto os nomes exatos das 82 tabelas do destino devem ser confirmados rodando `verificacao/07_relatorio_divergencias.sql` no SQL Editor do `piyqajwbrhewxisgkzgg`.

## 1. Comparação consolidada: Origem × Destino

| Objeto | Origem (Lovable Cloud — verificado 30/11/2026) | Destino (`piyqajwbrhewxisgkzgg` — informado 29/11/2026) | Situação |
|---|---:|---:|---|
| Tabelas `public` | **131** (41 com dados, 90 vazias) | **82** (9 com dados, 73 vazias) | 55 comuns, 76 ausentes no destino, 27 exclusivas do destino |
| Tabelas com RLS ativo | **131** / 131 | **82** / 82 | 100% nas existentes; aplicar nas 76 faltantes |
| Views `public` | **1** (`radar_globe_points`, `security_invoker=true`, 15 colunas) | *Não informado ainda* | Resolve divergência histórica 131 vs 132; incluída na Fase 03 |
| Colunas `public` | **1.551** (tabelas) + **15** (view) = **1.566** | *Não informado ainda* | Conferir via `verificacao/01_comparar_tabelas_e_colunas.sql` |
| Enums `public` | **4** (`app_role`, `data_kind`, `status_publicacao`, `via_google`) | *Não informado ainda* | Criação idempotente na Fase 02 |
| Schemas auxiliares | **1** (`private`) | *Não informado ainda* | Criação idempotente na Fase 01 |
| Funções `public` | **72** | **18** | Faltam ~54 funções públicas |
| Funções `private` | **5** | *Não informado ainda* | Criação idempotente na Fase 06 |
| Triggers `public` | **80** | **5** | Faltam ~75 triggers públicos |
| Triggers `auth` | **1** (`on_auth_user_created`) | *Não informado ainda* | Conferir antes da etapa de Auth |
| Políticas RLS `public` | **269** | **129** | Faltam ~140 políticas públicas |
| Políticas `storage.objects` | **4** (`creator_media_*`) | **0** | Aplicar na Fase 09 |
| Chaves estrangeiras (FKs) | **250** (240 `public` + 10 `auth.users`) | *Não informado ainda* | Conferir via `verificacao/06_verificar_integridade_referencial.sql` |
| Índices `public` | **287** (131 PK + 44 UNIQUE + 112 extras) | *Não informado ainda* | Aplicação idempotente na Fase 04 |
| Constraints `CHECK` | **357** | *Não informado ainda* | Aplicação idempotente na Fase 04 |
| Constraints `UNIQUE` | **44** | *Não informado ainda* | Aplicação idempotente na Fase 04 |
| Extensões instaladas | **7** (`pg_cron`, `pg_net`, `pg_stat_statements`, `pgcrypto`, `plpgsql`, `supabase_vault`, `uuid-ossp`) | *Não informado ainda* | Fase 01 |
| Contas `auth.users` | **1** (provedor `email`) | **1** | **CRÍTICO:** confirmar se os UUIDs coincidem antes de importar dados |
| Buckets Storage | **2** (`creator-media` do app + `database_export_27_11_26` temporário) | **0** | Criar apenas `creator-media` (privado, 200 MB) |
| Objetos Storage do app | **3** arquivos em `creator-media` | **0** | Migrar preservando caminhos exatos |

## 2. Tabelas comuns, ausentes e exclusivas do destino

- **Situação comprovada até o momento:** o dono informou em 29/11/2026 que o destino possui **82 tabelas**, das quais **55** coincidem com a origem, **76** tabelas da origem estão ausentes no destino e **27** tabelas existem exclusivamente no destino.

- **Lacuna aberta (sem improvisar):** a lista nominal completa das 82 tabelas do destino ainda não foi colada nesta conversa. Para obter o mapa nominal exato (comuns, ausentes, exclusivas e colunas divergentes) sem tocar em nenhum dado, rode **`verificacao/07_relatorio_divergencias.sql`** e **`verificacao/01_comparar_tabelas_e_colunas.sql`** no SQL Editor do `piyqajwbrhewxisgkzgg`.

- **Hipótese técnica explicativa (comprovada no repositório):** a pasta `supabase/migrations/` contém **19 tabelas legadas** ausentes na origem (listadas no documento `02_ESTRUTURAS_LEGADAS_E_OPERACOES_PERIGOSAS.md`), o que explica parte das 27 tabelas exclusivas presentes no destino. **Regra:** nenhuma tabela exclusiva do destino será apagada ou sobrescrita.

## 3. Dependências (250 FKs) e Ordem Segura de Criação / Carga (8 Níveis Topológicos)

O grafo de dependências das 240 FKs internas do schema `public` é um **DAG sem ciclos** (há apenas **2 auto-referências**: `factory_image_runs.factory_image_runs_parent_id_fkey`, `orders.orders_parent_order_id_fkey`).

- **Nível 0** (11 tabelas): `audit_events`, `intelligence_engine_runs`, `organizations`, `payment_webhook_events`, `profiles`, `radar_countries`, `radar_products`, `radar_sources`, `radar_translations`, `sales_page_publications`, `vigia_trava`
- **Nível 1** (8 tabelas): `onboarding_progress`, `opportunity_score_weights`, `organization_invitations`, `organization_members`, `radar_collections`, `radar_dates`, `radar_signals`, `workspaces`
- **Nível 2** (1 tabelas): `projects`
- **Nível 3** (50 tabelas): `ad_reference_collections`, `alerts`, `automation_rules`, `caixa_ninja`, `campaigns`, `cerebro_indice`, `cerebro_trechos`, `commerce_audit_events`, `commerce_settings`, `creator_projects`, `crm_message_templates`, `custom_funnels`, `customers`, `fx_rates`, `github_brain_connections`, `ia_ferramentas_log`, `idea_batches`, `inbound_webhook_endpoints`, `income_opportunities`, `infra_estado`, `infra_eventos`, `integration_connections`, `integration_oauth_states`, `integrations`, `ninja_ai_audit`, `ninja_ai_chat_messages`, `ninja_ai_governance`, `ninja_ai_usage`, `ninja_api_idempotency`, `ninja_api_keys`, `ninja_autopilot_audit`, `ninja_fraud_alerts`, `ninja_security_audit`, `notification_preferences`, `operating_costs`, `organic_groups`, `payment_provider_setups`, `plugin_permissions`, `product_research_jobs`, `products`, `radar_custom_dates`, `radar_risk_ceilings`, `seasonal_date_overrides`, `seasonal_dates`, `shipping_rules`, `sites`, `taste_settings`, `tax_rules`, `tracking_events`, `trust_policies`
- **Nível 4** (28 tabelas): `ad_reference_items`, `ads_control_actions`, `affiliate_partners`, `campaign_drafts`, `campaign_guardrails`, `creator_assets`, `creator_renders`, `customer_interactions`, `daily_metrics`, `experiments`, `factory_memory_items`, `fila_publicacao_organica`, `github_brain_secrets`, `inbound_webhook_events`, `inbound_webhook_secrets`, `integration_audit_logs`, `market_radar_offers`, `media_action_logs`, `media_control_rules`, `ninja_api_audit`, `offer_ideas`, `offers`, `physical_skus`, `product_viability_assessments`, `production_briefs`, `seo_pages`, `site_search_snapshots`, `trust_seals`
- **Nível 5** (19 tabelas): `checkout_offer_steps`, `creator_scene_jobs`, `customer_subscriptions`, `distribution_posts`, `experiment_results`, `factory_image_runs`, `geo_demand_index`, `idea_feedback`, `market_radar_observations`, `market_signals`, `offer_plans`, `opportunity_scores`, `orders`, `product_candidates`, `product_viability_history`, `radar_test_plans`, `sales_page_events`, `sales_page_operations`, `sales_page_versions`
- **Nível 6** (12 tabelas): `abandoned_carts`, `ad_test_creatives`, `affiliate_conversions`, `automation_runs`, `checkout_sessions`, `customer_memberships`, `deliverable_kits`, `offer_plan_versions`, `product_analyses`, `product_builds`, `product_rights_evidence`, `stock_movements`
- **Nível 7** (2 tabelas): `product_build_versions`, `product_launches`

## 4. Inventário Completo das 131 Tabelas da Origem (em ordem topológica)

| # | Nível | Tabela | Colunas | Linhas (Origem) | RLS | FKs | Triggers | Políticas |
|---:|---:|---|---:|---:|:---:|---:|---:|---:|
| 1 | 0 | `audit_events` | 9 | 63 | Sim | 0 | 0 | 1 |
| 2 | 0 | `intelligence_engine_runs` | 10 | 670 | Sim | 0 | 0 | 0 |
| 3 | 0 | `organizations` | 4 | 1 | Sim | 1 | 0 | 4 |
| 4 | 0 | `payment_webhook_events` | 7 | 0 | Sim | 0 | 0 | 0 |
| 5 | 0 | `profiles` | 4 | 1 | Sim | 1 | 0 | 3 |
| 6 | 0 | `radar_countries` | 10 | 250 | Sim | 0 | 0 | 1 |
| 7 | 0 | `radar_products` | 18 | 0 | Sim | 0 | 0 | 4 |
| 8 | 0 | `radar_sources` | 23 | 24 | Sim | 0 | 0 | 1 |
| 9 | 0 | `radar_translations` | 4 | 0 | Sim | 0 | 0 | 2 |
| 10 | 0 | `sales_page_publications` | 5 | 0 | Sim | 0 | 0 | 1 |
| 11 | 0 | `vigia_trava` | 2 | 0 | Sim | 0 | 0 | 0 |
| 12 | 1 | `onboarding_progress` | 7 | 1 | Sim | 1 | 0 | 1 |
| 13 | 1 | `opportunity_score_weights` | 5 | 0 | Sim | 1 | 0 | 4 |
| 14 | 1 | `organization_invitations` | 11 | 1 | Sim | 1 | 2 | 3 |
| 15 | 1 | `organization_members` | 5 | 1 | Sim | 2 | 2 | 2 |
| 16 | 1 | `radar_collections` | 10 | 677 | Sim | 1 | 0 | 1 |
| 17 | 1 | `radar_dates` | 9 | 522 | Sim | 2 | 0 | 1 |
| 18 | 1 | `radar_signals` | 18 | 17113 | Sim | 2 | 0 | 1 |
| 19 | 1 | `workspaces` | 4 | 1 | Sim | 1 | 0 | 2 |
| 20 | 2 | `projects` | 5 | 1 | Sim | 2 | 0 | 2 |
| 21 | 3 | `ad_reference_collections` | 6 | 0 | Sim | 2 | 1 | 4 |
| 22 | 3 | `alerts` | 11 | 1 | Sim | 1 | 0 | 1 |
| 23 | 3 | `automation_rules` | 13 | 0 | Sim | 1 | 2 | 4 |
| 24 | 3 | `caixa_ninja` | 18 | 9 | Sim | 1 | 1 | 1 |
| 25 | 3 | `campaigns` | 12 | 0 | Sim | 1 | 0 | 1 |
| 26 | 3 | `cerebro_indice` | 18 | 1 | Sim | 1 | 1 | 1 |
| 27 | 3 | `cerebro_trechos` | 12 | 4011 | Sim | 1 | 1 | 1 |
| 28 | 3 | `commerce_audit_events` | 9 | 0 | Sim | 1 | 0 | 1 |
| 29 | 3 | `commerce_settings` | 4 | 0 | Sim | 1 | 0 | 2 |
| 30 | 3 | `creator_projects` | 12 | 0 | Sim | 1 | 0 | 4 |
| 31 | 3 | `crm_message_templates` | 9 | 0 | Sim | 1 | 1 | 4 |
| 32 | 3 | `custom_funnels` | 8 | 0 | Sim | 1 | 1 | 4 |
| 33 | 3 | `customers` | 16 | 0 | Sim | 1 | 4 | 4 |
| 34 | 3 | `fx_rates` | 8 | 0 | Sim | 1 | 0 | 2 |
| 35 | 3 | `github_brain_connections` | 16 | 1 | Sim | 1 | 1 | 1 |
| 36 | 3 | `ia_ferramentas_log` | 10 | 830 | Sim | 1 | 1 | 1 |
| 37 | 3 | `idea_batches` | 13 | 2 | Sim | 2 | 1 | 2 |
| 38 | 3 | `inbound_webhook_endpoints` | 10 | 1 | Sim | 1 | 0 | 1 |
| 39 | 3 | `income_opportunities` | 15 | 0 | Sim | 2 | 1 | 4 |
| 40 | 3 | `infra_estado` | 8 | 1 | Sim | 1 | 1 | 1 |
| 41 | 3 | `infra_eventos` | 16 | 0 | Sim | 1 | 1 | 1 |
| 42 | 3 | `integration_connections` | 24 | 0 | Sim | 3 | 2 | 2 |
| 43 | 3 | `integration_oauth_states` | 11 | 2 | Sim | 2 | 0 | 0 |
| 44 | 3 | `integrations` | 8 | 0 | Sim | 1 | 0 | 1 |
| 45 | 3 | `ninja_ai_audit` | 16 | 0 | Sim | 2 | 0 | 2 |
| 46 | 3 | `ninja_ai_chat_messages` | 7 | 79 | Sim | 1 | 0 | 3 |
| 47 | 3 | `ninja_ai_governance` | 10 | 0 | Sim | 1 | 1 | 3 |
| 48 | 3 | `ninja_ai_usage` | 10 | 0 | Sim | 1 | 0 | 1 |
| 49 | 3 | `ninja_api_idempotency` | 6 | 0 | Sim | 1 | 0 | 0 |
| 50 | 3 | `ninja_api_keys` | 11 | 2 | Sim | 1 | 2 | 3 |
| 51 | 3 | `ninja_autopilot_audit` | 12 | 0 | Sim | 2 | 0 | 2 |
| 52 | 3 | `ninja_fraud_alerts` | 10 | 0 | Sim | 1 | 0 | 1 |
| 53 | 3 | `ninja_security_audit` | 11 | 1 | Sim | 1 | 0 | 1 |
| 54 | 3 | `notification_preferences` | 8 | 0 | Sim | 1 | 1 | 4 |
| 55 | 3 | `operating_costs` | 14 | 0 | Sim | 2 | 1 | 4 |
| 56 | 3 | `organic_groups` | 9 | 0 | Sim | 1 | 1 | 4 |
| 57 | 3 | `payment_provider_setups` | 12 | 0 | Sim | 1 | 1 | 3 |
| 58 | 3 | `plugin_permissions` | 8 | 0 | Sim | 3 | 0 | 3 |
| 59 | 3 | `product_research_jobs` | 15 | 0 | Sim | 1 | 1 | 1 |
| 60 | 3 | `products` | 11 | 0 | Sim | 1 | 2 | 1 |
| 61 | 3 | `radar_custom_dates` | 8 | 0 | Sim | 3 | 1 | 4 |
| 62 | 3 | `radar_risk_ceilings` | 9 | 0 | Sim | 2 | 1 | 4 |
| 63 | 3 | `seasonal_date_overrides` | 7 | 0 | Sim | 2 | 1 | 2 |
| 64 | 3 | `seasonal_dates` | 17 | 0 | Sim | 2 | 1 | 2 |
| 65 | 3 | `shipping_rules` | 15 | 0 | Sim | 1 | 0 | 2 |
| 66 | 3 | `sites` | 9 | 0 | Sim | 1 | 1 | 4 |
| 67 | 3 | `taste_settings` | 6 | 0 | Sim | 2 | 1 | 2 |
| 68 | 3 | `tax_rules` | 16 | 0 | Sim | 1 | 0 | 2 |
| 69 | 3 | `tracking_events` | 16 | 0 | Sim | 1 | 0 | 1 |
| 70 | 3 | `trust_policies` | 12 | 0 | Sim | 1 | 1 | 2 |
| 71 | 4 | `ad_reference_items` | 14 | 0 | Sim | 3 | 1 | 4 |
| 72 | 4 | `ads_control_actions` | 10 | 0 | Sim | 2 | 0 | 1 |
| 73 | 4 | `affiliate_partners` | 11 | 0 | Sim | 2 | 0 | 2 |
| 74 | 4 | `campaign_drafts` | 19 | 0 | Sim | 2 | 1 | 4 |
| 75 | 4 | `campaign_guardrails` | 13 | 0 | Sim | 2 | 0 | 1 |
| 76 | 4 | `creator_assets` | 12 | 2 | Sim | 3 | 1 | 4 |
| 77 | 4 | `creator_renders` | 9 | 0 | Sim | 2 | 0 | 1 |
| 78 | 4 | `customer_interactions` | 8 | 0 | Sim | 2 | 1 | 4 |
| 79 | 4 | `daily_metrics` | 12 | 0 | Sim | 2 | 0 | 1 |
| 80 | 4 | `experiments` | 17 | 0 | Sim | 3 | 1 | 4 |
| 81 | 4 | `factory_memory_items` | 9 | 0 | Sim | 3 | 1 | 2 |
| 82 | 4 | `fila_publicacao_organica` | 14 | 0 | Sim | 4 | 0 | 3 |
| 83 | 4 | `github_brain_secrets` | 3 | 1 | Sim | 1 | 0 | 0 |
| 84 | 4 | `inbound_webhook_events` | 10 | 1 | Sim | 2 | 1 | 1 |
| 85 | 4 | `inbound_webhook_secrets` | 3 | 1 | Sim | 1 | 0 | 0 |
| 86 | 4 | `integration_audit_logs` | 10 | 0 | Sim | 4 | 0 | 1 |
| 87 | 4 | `market_radar_offers` | 27 | 0 | Sim | 2 | 0 | 3 |
| 88 | 4 | `media_action_logs` | 15 | 0 | Sim | 2 | 0 | 1 |
| 89 | 4 | `media_control_rules` | 18 | 0 | Sim | 2 | 0 | 1 |
| 90 | 4 | `ninja_api_audit` | 8 | 8 | Sim | 2 | 0 | 1 |
| 91 | 4 | `offer_ideas` | 23 | 6 | Sim | 3 | 1 | 3 |
| 92 | 4 | `offers` | 13 | 0 | Sim | 2 | 0 | 2 |
| 93 | 4 | `physical_skus` | 11 | 0 | Sim | 2 | 1 | 3 |
| 94 | 4 | `product_viability_assessments` | 18 | 0 | Sim | 3 | 2 | 4 |
| 95 | 4 | `production_briefs` | 12 | 0 | Sim | 3 | 2 | 2 |
| 96 | 4 | `seo_pages` | 21 | 2 | Sim | 3 | 3 | 4 |
| 97 | 4 | `site_search_snapshots` | 11 | 0 | Sim | 2 | 1 | 1 |
| 98 | 4 | `trust_seals` | 8 | 0 | Sim | 3 | 1 | 2 |
| 99 | 5 | `checkout_offer_steps` | 8 | 0 | Sim | 3 | 0 | 2 |
| 100 | 5 | `creator_scene_jobs` | 13 | 1 | Sim | 2 | 0 | 1 |
| 101 | 5 | `customer_subscriptions` | 18 | 0 | Sim | 3 | 0 | 1 |
| 102 | 5 | `distribution_posts` | 17 | 0 | Sim | 3 | 1 | 4 |
| 103 | 5 | `experiment_results` | 9 | 0 | Sim | 2 | 1 | 3 |
| 104 | 5 | `factory_image_runs` | 13 | 0 | Sim | 5 | 1 | 3 |
| 105 | 5 | `geo_demand_index` | 8 | 0 | Sim | 3 | 0 | 1 |
| 106 | 5 | `idea_feedback` | 8 | 1 | Sim | 3 | 1 | 2 |
| 107 | 5 | `market_radar_observations` | 12 | 0 | Sim | 1 | 0 | 1 |
| 108 | 5 | `market_signals` | 15 | 0 | Sim | 3 | 0 | 1 |
| 109 | 5 | `offer_plans` | 13 | 2 | Sim | 3 | 1 | 3 |
| 110 | 5 | `opportunity_scores` | 12 | 0 | Sim | 3 | 0 | 1 |
| 111 | 5 | `orders` | 36 | 0 | Sim | 7 | 1 | 1 |
| 112 | 5 | `product_candidates` | 26 | 0 | Sim | 3 | 1 | 4 |
| 113 | 5 | `product_viability_history` | 7 | 0 | Sim | 2 | 0 | 1 |
| 114 | 5 | `radar_test_plans` | 25 | 0 | Sim | 3 | 1 | 4 |
| 115 | 5 | `sales_page_events` | 6 | 0 | Sim | 3 | 0 | 1 |
| 116 | 5 | `sales_page_operations` | 11 | 5 | Sim | 3 | 1 | 1 |
| 117 | 5 | `sales_page_versions` | 7 | 3 | Sim | 3 | 1 | 1 |
| 118 | 6 | `abandoned_carts` | 16 | 0 | Sim | 4 | 0 | 1 |
| 119 | 6 | `ad_test_creatives` | 14 | 0 | Sim | 3 | 2 | 4 |
| 120 | 6 | `affiliate_conversions` | 13 | 0 | Sim | 3 | 0 | 1 |
| 121 | 6 | `automation_runs` | 15 | 0 | Sim | 4 | 0 | 1 |
| 122 | 6 | `checkout_sessions` | 14 | 0 | Sim | 3 | 0 | 1 |
| 123 | 6 | `customer_memberships` | 12 | 0 | Sim | 5 | 0 | 1 |
| 124 | 6 | `deliverable_kits` | 8 | 1 | Sim | 3 | 1 | 3 |
| 125 | 6 | `offer_plan_versions` | 10 | 3 | Sim | 3 | 1 | 2 |
| 126 | 6 | `product_analyses` | 8 | 0 | Sim | 2 | 1 | 1 |
| 127 | 6 | `product_builds` | 30 | 0 | Sim | 3 | 2 | 4 |
| 128 | 6 | `product_rights_evidence` | 18 | 0 | Sim | 2 | 2 | 4 |
| 129 | 6 | `stock_movements` | 9 | 0 | Sim | 3 | 0 | 1 |
| 130 | 7 | `product_build_versions` | 11 | 0 | Sim | 2 | 1 | 2 |
| 131 | 7 | `product_launches` | 8 | 0 | Sim | 3 | 1 | 4 |

## 5. Enums e Extensões

- **Enums `public` (4):**

  - `app_role`: `Owner`, `Admin`, `Manager`, `Analyst`, `Operator`, `Viewer`

  - `data_kind`: `OBSERVED`, `ESTIMATE`, `DEMO`

  - `status_publicacao`: `aguardando`, `processando`, `sucesso`, `erro`

  - `via_google`: `search_seo`, `merchant_shopping`, `youtube_video`, `maps_local`

- **Extensões observadas na origem (7):** `pg_cron` (1.6.4), `pg_net` (0.20.4), `pg_stat_statements` (1.11), `pgcrypto` (1.3), `plpgsql` (1.0), `supabase_vault` (0.3.1), `uuid-ossp` (1.1).

## 6. Inventário de Funções (72 `public` + 5 `private` = 77)

### Schema `private` (5 funções)

- `private.can_manage_project(_project uuid)` — `SECURITY DEFINER`
- `private.commerce_audit(_project uuid, _entity text, _entity_id uuid, _action text, _origin text, _meta jsonb)` — `SECURITY DEFINER`
- `private.physical_skus_guard()` — `SECURITY DEFINER`
- `private.trust_policy_audit()` — `SECURITY DEFINER`
- `private.trust_seal_guard()` — `SECURITY DEFINER`

### Schema `public` (72 funções)

- `public.a19_scope()` — `SECURITY DEFINER`
- `public.accept_organization_invitation(_token text)` — `SECURITY DEFINER`
- `public.ad_reference_collections_fill()` — `SECURITY DEFINER`
- `public.ad_reference_items_fill()` — `SECURITY DEFINER`
- `public.atc_results_source()` — `SECURITY INVOKER`
- `public.audit_log_change()` — `SECURITY DEFINER`
- `public.automation_execute_action(_project uuid, _action text, _value text, _customer uuid, _run uuid, _rule uuid)` — `SECURITY DEFINER`
- `public.automation_fire(_project uuid, _trigger text, _customer uuid, _order uuid, _stage text, _dedupe text)` — `SECURITY DEFINER`
- `public.automation_on_customer()` — `SECURITY DEFINER`
- `public.automation_on_order()` — `SECURITY DEFINER`
- `public.automation_rules_fill()` — `SECURITY DEFINER`
- `public.brain_fill_scope()` — `SECURITY DEFINER`
- `public.campaign_drafts_fill()` — `SECURITY DEFINER`
- `public.can_access_project(_project uuid)` — `SECURITY DEFINER`
- `public.can_write_project(_project uuid)` — `SECURITY DEFINER`
- `public.cerebro_buscar(_project uuid, _q text, _limit integer)` — `SECURITY INVOKER`
- `public.commerce_adjust_stock(_sku uuid, _delta integer, _reason text)` — `SECURITY DEFINER`
- `public.commerce_commit_order_stock(_order uuid)` — `SECURITY DEFINER`
- `public.commerce_mark_commission_paid(_conversion uuid, _payout_reference text)` — `SECURITY DEFINER`
- `public.commerce_promote_affiliate_commissions(_project uuid)` — `SECURITY DEFINER`
- `public.commerce_release_order_stock(_order uuid)` — `SECURITY DEFINER`
- `public.create_ninja_organization(p_name text, p_workspace_name text, p_project_name text)` — `SECURITY DEFINER`
- `public.creator_assets_check_product()` — `SECURITY DEFINER`
- `public.creator_media_project(_name text)` — `SECURITY INVOKER`
- `public.crm_message_templates_fill()` — `SECURITY DEFINER`
- `public.custom_funnels_fill()` — `SECURITY DEFINER`
- `public.customer_interactions_fill()` — `SECURITY DEFINER`
- `public.customers_fill()` — `SECURITY DEFINER`
- `public.decide_automation_run(_run_id uuid, _approve boolean)` — `SECURITY DEFINER`
- `public.distribution_posts_fill()` — `SECURITY DEFINER`
- `public.experiment_results_fill()` — `SECURITY DEFINER`
- `public.experiments_fill()` — `SECURITY DEFINER`
- `public.handle_new_user()` — `SECURITY DEFINER`
- `public.has_org_role(_org uuid, _roles app_role[])` — `SECURITY DEFINER`
- `public.inbound_webhook_events_fill()` — `SECURITY DEFINER`
- `public.income_opportunities_fill()` — `SECURITY DEFINER`
- `public.infra_auditar_banco_catalogo()` — `SECURITY DEFINER`
- `public.is_org_member(_org uuid)` — `SECURITY DEFINER`
- `public.ninja_api_keys_fill()` — `SECURITY DEFINER`
- `public.ninja_list_user_sessions(p_user_id uuid)` — `SECURITY DEFINER`
- `public.ninja_revoke_user_session(p_user_id uuid, p_session_id uuid)` — `SECURITY DEFINER`
- `public.notification_preferences_fill()` — `SECURITY INVOKER`
- `public.operating_costs_fill()` — `SECURITY DEFINER`
- `public.organic_groups_fill()` — `SECURITY DEFINER`
- `public.organization_invitations_fill()` — `SECURITY DEFINER`
- `public.organization_member_directory(_org uuid)` — `SECURITY DEFINER`
- `public.organization_members_guard()` — `SECURITY DEFINER`
- `public.payment_provider_setups_guard()` — `SECURITY INVOKER`
- `public.pb_fill()` — `SECURITY INVOKER`
- `public.product_build_versions_fill()` — `SECURITY DEFINER`
- `public.product_builds_fill()` — `SECURITY DEFINER`
- `public.product_candidates_fill()` — `SECURITY DEFINER`
- `public.product_dedupe_key(_title text, _url text)` — `SECURITY INVOKER`
- `public.product_launches_fill()` — `SECURITY DEFINER`
- `public.product_rights_evidence_fill()` — `SECURITY DEFINER`
- `public.product_server_only()` — `SECURITY DEFINER`
- `public.product_viability_assessments_fill()` — `SECURITY DEFINER`
- `public.product_viability_assessments_log()` — `SECURITY DEFINER`
- `public.radar_custom_dates_fill()` — `SECURITY DEFINER`
- `public.radar_risk_ceilings_fill()` — `SECURITY DEFINER`
- `public.radar_test_plans_fill()` — `SECURITY DEFINER`
- `public.sales_governance_owner()` — `SECURITY INVOKER`
- `public.sales_page_claim(_project uuid, _user uuid, _message text, _intent text)` — `SECURITY DEFINER`
- `public.sales_page_protect()` — `SECURITY INVOKER`
- `public.sales_page_release(_operation uuid, _page uuid, _version integer, _explicit boolean)` — `SECURITY DEFINER`
- `public.sales_page_remove_public()` — `SECURITY DEFINER`
- `public.sales_page_save(_operation uuid, _page uuid, _expected integer, _product uuid, _origin text, _document jsonb, _provider text)` — `SECURITY DEFINER`
- `public.sales_page_scope()` — `SECURITY DEFINER`
- `public.sales_page_track(_slug text, _kind text)` — `SECURITY DEFINER`
- `public.seo_pages_fill()` — `SECURITY DEFINER`
- `public.site_search_snapshots_fill()` — `SECURITY DEFINER`
- `public.sites_fill()` — `SECURITY DEFINER`

## 7. Inventário de Triggers (80 `public` + 1 `auth`)

- **Auth (1):** `auth.users` → `on_auth_user_created` (`AFTER INSERT` → `handle_new_user()`)

- **Public (80):**

  - `ad_reference_collections` → `ad_reference_collections_fill`
  - `ad_reference_items` → `ad_reference_items_fill`
  - `ad_test_creatives` → `atc_results`
  - `ad_test_creatives` → `atc_scope`
  - `automation_rules` → `audit_automation_rules`
  - `automation_rules` → `automation_rules_fill`
  - `caixa_ninja` → `caixa_ninja_scope`
  - `campaign_drafts` → `campaign_drafts_fill`
  - `cerebro_indice` → `cerebro_indice_scope`
  - `cerebro_trechos` → `cerebro_trechos_scope`
  - `creator_assets` → `creator_assets_check_product`
  - `crm_message_templates` → `crm_message_templates_fill`
  - `custom_funnels` → `custom_funnels_fill`
  - `customer_interactions` → `customer_interactions_fill`
  - `customers` → `audit_customers_delete`
  - `customers` → `automation_on_customer_insert`
  - `customers` → `automation_on_customer_stage`
  - `customers` → `customers_fill`
  - `deliverable_kits` → `dk_scope`
  - `distribution_posts` → `distribution_posts_fill`
  - `experiment_results` → `experiment_results_fill`
  - `experiments` → `experiments_fill`
  - `factory_image_runs` → `fir_scope`
  - `factory_memory_items` → `fmi_scope`
  - `github_brain_connections` → `github_brain_connections_scope`
  - `ia_ferramentas_log` → `ia_ferramentas_log_scope`
  - `idea_batches` → `ib_scope`
  - `idea_feedback` → `if_scope`
  - `inbound_webhook_events` → `inbound_webhook_events_fill`
  - `income_opportunities` → `income_opportunities_fill`
  - `infra_estado` → `infra_estado_scope`
  - `infra_eventos` → `infra_eventos_scope`
  - `integration_connections` → `audit_integration_connections_change`
  - `integration_connections` → `audit_integration_connections_status`
  - `ninja_ai_governance` → `sales_governance_owner`
  - `ninja_api_keys` → `audit_ninja_api_keys`
  - `ninja_api_keys` → `ninja_api_keys_fill`
  - `notification_preferences` → `notification_preferences_fill`
  - `offer_ideas` → `oi_scope`
  - `offer_plan_versions` → `opv_scope`
  - `offer_plans` → `op_scope`
  - `operating_costs` → `operating_costs_fill`
  - `orders` → `automation_on_order_paid`
  - `organic_groups` → `organic_groups_fill`
  - `organization_invitations` → `audit_organization_invitations`
  - `organization_invitations` → `organization_invitations_fill`
  - `organization_members` → `audit_organization_members`
  - `organization_members` → `organization_members_guard`
  - `payment_provider_setups` → `payment_provider_setups_guard`
  - `physical_skus` → `physical_skus_guard`
  - `product_analyses` → `product_analyses_server_only`
  - `product_build_versions` → `product_build_versions_fill`
  - `product_builds` → `audit_product_builds`
  - `product_builds` → `product_builds_fill`
  - `product_candidates` → `product_candidates_fill`
  - `product_launches` → `product_launches_fill`
  - `product_research_jobs` → `product_research_jobs_server_only`
  - `product_rights_evidence` → `audit_product_rights_evidence`
  - `product_rights_evidence` → `product_rights_evidence_fill`
  - `product_viability_assessments` → `product_viability_assessments_fill`
  - `product_viability_assessments` → `product_viability_assessments_log`
  - `production_briefs` → `pb_fill`
  - `production_briefs` → `pb_scope`
  - `products` → `audit_products_delete`
  - `products` → `audit_products_update`
  - `radar_custom_dates` → `radar_custom_dates_fill`
  - `radar_risk_ceilings` → `radar_risk_ceilings_fill`
  - `radar_test_plans` → `radar_test_plans_fill`
  - `sales_page_operations` → `sales_operations_scope`
  - `sales_page_versions` → `sales_versions_scope`
  - `seasonal_date_overrides` → `sdo_scope`
  - `seasonal_dates` → `sd_scope`
  - `seo_pages` → `sales_page_protect`
  - `seo_pages` → `sales_page_remove_public`
  - `seo_pages` → `seo_pages_fill`
  - `site_search_snapshots` → `site_search_snapshots_fill`
  - `sites` → `sites_fill`
  - `taste_settings` → `ts_scope`
  - `trust_policies` → `trust_policy_audit`
  - `trust_seals` → `trust_seal_guard`

## 8. Inventário de Auth e Storage

- **Auth:** 1 usuário ativo na origem (provedor `email`), 1 trigger `on_auth_user_created` em `auth.users`, 10 tabelas `public` com FK direta para `auth.users` (4 delas com dados: `profiles` [1], `organizations` [1], `organization_members` [1], `integration_oauth_states` [2]).

- **Storage:**

  - Bucket **`creator-media`** (privado, `public = false`, limite `209715200` bytes = 200 MB): **3 objetos**:

    1. `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/5e6d39d2-55c7-4190-96ba-df2413211520.png` (190.637 bytes, `image/png`)

    2. `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/e61338b9-9eab-4009-bab7-0f8f2fdb14c6.jpg` (172.154 bytes, `image/jpeg`)

    3. `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/ede20ab5-6a4d-4caf-bc59-49a4bd0555e6.png` (1.646.747 bytes, `image/png`)

  - Políticas `storage.objects` (4): `creator_media_read`, `creator_media_insert`, `creator_media_update`, `creator_media_delete`.

  - Bucket **`database_export_27_11_26`** (`happy-little-helper-014_261127.backup`, 4.353.066 bytes): artefato temporário da exportação oficial — **NÃO migrar**.
