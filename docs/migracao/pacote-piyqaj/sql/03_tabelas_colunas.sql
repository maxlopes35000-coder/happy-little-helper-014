-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 03 — Tabelas, Colunas e View (131 tabelas / 1.551 colunas + 1 view radar_globe_points / 15 colunas = 1.566)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- Ordem segura de criação: Nível topológico 0 -> 7 (DAG sem ciclos).
-- Para tabelas que já existem no destino, CREATE TABLE IF NOT EXISTS não altera nada
-- e os blocos ALTER TABLE ... ADD COLUMN IF NOT EXISTS adicionam apenas colunas faltantes.
-- Colunas NOT NULL sem DEFAULT são adicionadas como nullable no ALTER TABLE para não
-- falhar em tabelas já populadas no destino; validar e aplicar NOT NULL após migração de dados.

-- [Nível 0] public.audit_events (9 colunas | linhas na origem: 63)
CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  organization_id uuid NOT NULL,
  project_id uuid,
  actor_user_id uuid,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id uuid,
  changed_fields text[] DEFAULT '{}'::text[] NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS project_id uuid;
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS actor_user_id uuid;
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS target_table text; -- NOT NULL na origem (sem default)
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS target_id uuid;
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS changed_fields text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.audit_events ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.audit_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.audit_events TO authenticated;
GRANT ALL ON TABLE public.audit_events TO service_role;

-- [Nível 0] public.intelligence_engine_runs (10 colunas | linhas na origem: 670)
CREATE TABLE IF NOT EXISTS public.intelligence_engine_runs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  started_at timestamp with time zone DEFAULT now() NOT NULL,
  finished_at timestamp with time zone,
  status text DEFAULT 'running'::text NOT NULL,
  offers_scanned integer DEFAULT 0 NOT NULL,
  signals_collected integer DEFAULT 0 NOT NULL,
  scores_written integer DEFAULT 0 NOT NULL,
  offers_without_signals integer DEFAULT 0 NOT NULL,
  geo_rows_written integer DEFAULT 0 NOT NULL,
  error_message text
);
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS started_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS finished_at timestamp with time zone;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS status text DEFAULT 'running'::text NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS offers_scanned integer DEFAULT 0 NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS signals_collected integer DEFAULT 0 NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS scores_written integer DEFAULT 0 NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS offers_without_signals integer DEFAULT 0 NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS geo_rows_written integer DEFAULT 0 NOT NULL;
ALTER TABLE public.intelligence_engine_runs ADD COLUMN IF NOT EXISTS error_message text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.intelligence_engine_runs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.intelligence_engine_runs TO authenticated;
GRANT ALL ON TABLE public.intelligence_engine_runs TO service_role;

-- [Nível 0] public.organizations (4 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS owner_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organizations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organizations TO authenticated;
GRANT ALL ON TABLE public.organizations TO service_role;

-- [Nível 0] public.payment_webhook_events (7 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  status text DEFAULT 'received'::text NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL,
  processed_at timestamp with time zone,
  payload jsonb DEFAULT '{}'::jsonb NOT NULL
);
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS provider_event_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS status text DEFAULT 'received'::text NOT NULL;
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS received_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;
ALTER TABLE public.payment_webhook_events ADD COLUMN IF NOT EXISTS payload jsonb DEFAULT '{}'::jsonb NOT NULL;
GRANT SELECT ON TABLE public.payment_webhook_events TO anon;
GRANT ALL ON TABLE public.payment_webhook_events TO service_role;

-- [Nível 0] public.profiles (4 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

-- [Nível 0] public.radar_countries (10 colunas | linhas na origem: 250)
CREATE TABLE IF NOT EXISTS public.radar_countries (
  iso2 character(2) NOT NULL,
  name_pt text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  continent text NOT NULL,
  subregion text,
  currencies text[] DEFAULT '{}'::text[] NOT NULL,
  languages text[] DEFAULT '{}'::text[] NOT NULL,
  timezones text[] DEFAULT '{}'::text[] NOT NULL,
  iso_num text
);
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS iso2 character(2); -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS name_pt text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS lat double precision; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS lng double precision; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS continent text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS subregion text;
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS currencies text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS languages text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS timezones text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.radar_countries ADD COLUMN IF NOT EXISTS iso_num text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_countries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_countries TO authenticated;
GRANT ALL ON TABLE public.radar_countries TO service_role;

-- [Nível 0] public.radar_products (18 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.radar_products (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  platform text NOT NULL,
  product_kind text DEFAULT 'info'::text NOT NULL,
  country_code text NOT NULL,
  title text NOT NULL,
  title_lang text,
  price numeric,
  currency text,
  commission_pct numeric,
  affiliate_url text,
  sales_signal numeric,
  sales_signal_label text,
  origin text DEFAULT 'MANUAL'::text NOT NULL,
  natural_key text NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS platform text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS product_kind text DEFAULT 'info'::text NOT NULL;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS country_code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS title_lang text;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS price numeric;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS commission_pct numeric;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS affiliate_url text;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS sales_signal numeric;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS sales_signal_label text;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS origin text DEFAULT 'MANUAL'::text NOT NULL;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS natural_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_products ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_products TO authenticated;
GRANT ALL ON TABLE public.radar_products TO service_role;

-- [Nível 0] public.radar_sources (23 colunas | linhas na origem: 24)
CREATE TABLE IF NOT EXISTS public.radar_sources (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  slug text NOT NULL,
  name text NOT NULL,
  kind text NOT NULL,
  delivers text NOT NULL,
  coverage text NOT NULL,
  doc_url text,
  site_url text,
  doc_confirmed boolean DEFAULT false NOT NULL,
  cadence_minutes integer,
  daily_quota integer,
  quota_unit text,
  credential_env text[] DEFAULT '{}'::text[] NOT NULL,
  collector_status text DEFAULT 'planejado'::text NOT NULL,
  state text DEFAULT 'aguardando_credenciais'::text NOT NULL,
  last_ok_at timestamp with time zone,
  last_error text,
  next_run_at timestamp with time zone,
  quota_day date,
  quota_used_today integer DEFAULT 0 NOT NULL,
  sort_order integer DEFAULT 100 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  cursor integer DEFAULT 0 NOT NULL
);
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS slug text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS delivers text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS coverage text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS doc_url text;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS site_url text;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS doc_confirmed boolean DEFAULT false NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS cadence_minutes integer;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS daily_quota integer;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS quota_unit text;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS credential_env text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS collector_status text DEFAULT 'planejado'::text NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS state text DEFAULT 'aguardando_credenciais'::text NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS last_ok_at timestamp with time zone;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS last_error text;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS next_run_at timestamp with time zone;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS quota_day date;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS quota_used_today integer DEFAULT 0 NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 100 NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_sources ADD COLUMN IF NOT EXISTS cursor integer DEFAULT 0 NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_sources TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_sources TO authenticated;
GRANT ALL ON TABLE public.radar_sources TO service_role;

-- [Nível 0] public.radar_translations (4 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.radar_translations (
  text_hash text NOT NULL,
  target_lang text DEFAULT 'pt-BR'::text NOT NULL,
  translated text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.radar_translations ADD COLUMN IF NOT EXISTS text_hash text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_translations ADD COLUMN IF NOT EXISTS target_lang text DEFAULT 'pt-BR'::text NOT NULL;
ALTER TABLE public.radar_translations ADD COLUMN IF NOT EXISTS translated text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_translations ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_translations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_translations TO authenticated;
GRANT ALL ON TABLE public.radar_translations TO service_role;

-- [Nível 0] public.sales_page_publications (5 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.sales_page_publications (
  slug text NOT NULL,
  version integer NOT NULL,
  document jsonb NOT NULL,
  verified_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sales_page_publications ADD COLUMN IF NOT EXISTS slug text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_publications ADD COLUMN IF NOT EXISTS version integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_publications ADD COLUMN IF NOT EXISTS document jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_publications ADD COLUMN IF NOT EXISTS verified_at timestamp with time zone;
ALTER TABLE public.sales_page_publications ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_publications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_publications TO authenticated;
GRANT ALL ON TABLE public.sales_page_publications TO service_role;

-- [Nível 0] public.vigia_trava (2 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.vigia_trava (
  id text NOT NULL,
  expira_em timestamp with time zone NOT NULL
);
ALTER TABLE public.vigia_trava ADD COLUMN IF NOT EXISTS id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.vigia_trava ADD COLUMN IF NOT EXISTS expira_em timestamp with time zone; -- NOT NULL na origem (sem default)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.vigia_trava TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.vigia_trava TO authenticated;
GRANT ALL ON TABLE public.vigia_trava TO service_role;

-- [Nível 1] public.onboarding_progress (7 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.onboarding_progress (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  current_step integer DEFAULT 1 NOT NULL,
  completed boolean DEFAULT false NOT NULL,
  data jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS user_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS current_step integer DEFAULT 1 NOT NULL;
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS completed boolean DEFAULT false NOT NULL;
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS data jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.onboarding_progress ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.onboarding_progress TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.onboarding_progress TO authenticated;
GRANT ALL ON TABLE public.onboarding_progress TO service_role;

-- [Nível 1] public.opportunity_score_weights (5 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.opportunity_score_weights (
  organization_id uuid NOT NULL,
  criterion text NOT NULL,
  weight numeric(4,3) NOT NULL,
  updated_by uuid,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.opportunity_score_weights ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_score_weights ADD COLUMN IF NOT EXISTS criterion text; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_score_weights ADD COLUMN IF NOT EXISTS weight numeric(4,3); -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_score_weights ADD COLUMN IF NOT EXISTS updated_by uuid;
ALTER TABLE public.opportunity_score_weights ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.opportunity_score_weights TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.opportunity_score_weights TO authenticated;
GRANT ALL ON TABLE public.opportunity_score_weights TO service_role;

-- [Nível 1] public.organization_invitations (11 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  organization_id uuid NOT NULL,
  email text NOT NULL,
  role app_role NOT NULL,
  token_hash text NOT NULL,
  invited_by uuid,
  expires_at timestamp with time zone DEFAULT (now() + '7 days'::interval) NOT NULL,
  accepted_at timestamp with time zone,
  accepted_by uuid,
  revoked_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS email text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS role app_role; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS token_hash text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS invited_by uuid;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone DEFAULT (now() + '7 days'::interval) NOT NULL;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS accepted_at timestamp with time zone;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS accepted_by uuid;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS revoked_at timestamp with time zone;
ALTER TABLE public.organization_invitations ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_invitations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_invitations TO authenticated;
GRANT ALL ON TABLE public.organization_invitations TO service_role;

-- [Nível 1] public.organization_members (5 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role app_role DEFAULT 'Viewer'::app_role NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS user_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS role app_role DEFAULT 'Viewer'::app_role NOT NULL;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_members TO authenticated;
GRANT ALL ON TABLE public.organization_members TO service_role;

-- [Nível 1] public.radar_collections (10 colunas | linhas na origem: 677)
CREATE TABLE IF NOT EXISTS public.radar_collections (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  source_id uuid NOT NULL,
  started_at timestamp with time zone DEFAULT now() NOT NULL,
  finished_at timestamp with time zone,
  status text DEFAULT 'rodando'::text NOT NULL,
  rows_written integer DEFAULT 0 NOT NULL,
  quota_used integer DEFAULT 0 NOT NULL,
  error text,
  trigger text DEFAULT 'agendada'::text NOT NULL,
  requested_by uuid
);
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS source_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS started_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS finished_at timestamp with time zone;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS status text DEFAULT 'rodando'::text NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS rows_written integer DEFAULT 0 NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS quota_used integer DEFAULT 0 NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS error text;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS trigger text DEFAULT 'agendada'::text NOT NULL;
ALTER TABLE public.radar_collections ADD COLUMN IF NOT EXISTS requested_by uuid;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_collections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_collections TO authenticated;
GRANT ALL ON TABLE public.radar_collections TO service_role;

-- [Nível 1] public.radar_dates (9 colunas | linhas na origem: 522)
CREATE TABLE IF NOT EXISTS public.radar_dates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  source_id uuid NOT NULL,
  country_code character(2) NOT NULL,
  date date NOT NULL,
  name text NOT NULL,
  local_name text,
  kind text DEFAULT 'feriado'::text NOT NULL,
  collected_at timestamp with time zone NOT NULL,
  natural_key text NOT NULL
);
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS source_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS country_code character(2); -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS date date; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS local_name text;
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS kind text DEFAULT 'feriado'::text NOT NULL;
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS collected_at timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_dates ADD COLUMN IF NOT EXISTS natural_key text; -- NOT NULL na origem (sem default)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_dates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_dates TO authenticated;
GRANT ALL ON TABLE public.radar_dates TO service_role;

-- [Nível 1] public.radar_signals (18 colunas | linhas na origem: 17113)
CREATE TABLE IF NOT EXISTS public.radar_signals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  source_id uuid NOT NULL,
  signal_type text NOT NULL,
  country_code character(2),
  category text,
  term text NOT NULL,
  trend text,
  value numeric,
  unit text,
  window_label text,
  entered_at timestamp with time zone DEFAULT now() NOT NULL,
  collected_at timestamp with time zone NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  confidence text DEFAULT 'media'::text NOT NULL,
  methodology text NOT NULL,
  source_type text DEFAULT 'observado'::text NOT NULL,
  source_url text,
  natural_key text NOT NULL
);
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS source_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS signal_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS country_code character(2);
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS term text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS trend text;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS value numeric;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS unit text;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS window_label text;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS entered_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS collected_at timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS confidence text DEFAULT 'media'::text NOT NULL;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS methodology text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS source_type text DEFAULT 'observado'::text NOT NULL;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.radar_signals ADD COLUMN IF NOT EXISTS natural_key text; -- NOT NULL na origem (sem default)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_signals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_signals TO authenticated;
GRANT ALL ON TABLE public.radar_signals TO service_role;

-- [Nível 1] public.workspaces (4 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.workspaces (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  organization_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.workspaces ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.workspaces ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.workspaces ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.workspaces ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspaces TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspaces TO authenticated;
GRANT ALL ON TABLE public.workspaces TO service_role;

-- [Nível 2] public.projects (5 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  workspace_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;
GRANT ALL ON TABLE public.projects TO service_role;

-- [Nível 3] public.ad_reference_collections (6 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ad_reference_collections (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  name text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.ad_reference_collections ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_reference_collections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_reference_collections TO authenticated;
GRANT ALL ON TABLE public.ad_reference_collections TO service_role;

-- [Nível 3] public.alerts (11 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.alerts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  title text NOT NULL,
  detail text,
  severity text DEFAULT 'info'::text NOT NULL,
  resolved boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  rule_id text,
  fingerprint text,
  source text,
  window_key text
);
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS detail text;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS severity text DEFAULT 'info'::text NOT NULL;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS resolved boolean DEFAULT false NOT NULL;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS rule_id text;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS fingerprint text;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS source text;
ALTER TABLE public.alerts ADD COLUMN IF NOT EXISTS window_key text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.alerts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.alerts TO authenticated;
GRANT ALL ON TABLE public.alerts TO service_role;

-- [Nível 3] public.automation_rules (13 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.automation_rules (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  trigger_type text NOT NULL,
  trigger_stage text,
  condition_source text,
  action_type text NOT NULL,
  action_value text NOT NULL,
  requires_approval boolean DEFAULT false NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS trigger_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS trigger_stage text;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS condition_source text;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS action_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS action_value text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS requires_approval boolean DEFAULT false NOT NULL;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.automation_rules ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.automation_rules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.automation_rules TO authenticated;
GRANT ALL ON TABLE public.automation_rules TO service_role;

-- [Nível 3] public.caixa_ninja (18 colunas | linhas na origem: 9)
CREATE TABLE IF NOT EXISTS public.caixa_ninja (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  area text NOT NULL,
  peso text NOT NULL,
  status text DEFAULT 'aguardando'::text NOT NULL,
  titulo text NOT NULL,
  explicacao text DEFAULT ''::text NOT NULL,
  sugestao text DEFAULT ''::text NOT NULL,
  acao text,
  alvo text,
  resultado text,
  ref text NOT NULL,
  selo text DEFAULT 'OBSERVADO'::text NOT NULL,
  criado_em timestamp with time zone DEFAULT now() NOT NULL,
  decidido_em timestamp with time zone,
  decidido_por uuid
);
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS area text; -- NOT NULL na origem (sem default)
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS peso text; -- NOT NULL na origem (sem default)
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS status text DEFAULT 'aguardando'::text NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS titulo text; -- NOT NULL na origem (sem default)
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS explicacao text DEFAULT ''::text NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS sugestao text DEFAULT ''::text NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS acao text;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS alvo text;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS resultado text;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS ref text; -- NOT NULL na origem (sem default)
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS selo text DEFAULT 'OBSERVADO'::text NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS criado_em timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS decidido_em timestamp with time zone;
ALTER TABLE public.caixa_ninja ADD COLUMN IF NOT EXISTS decidido_por uuid;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.caixa_ninja TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.caixa_ninja TO authenticated;
GRANT ALL ON TABLE public.caixa_ninja TO service_role;

-- [Nível 3] public.campaigns (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  channel text DEFAULT 'meta'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  daily_budget_cents integer DEFAULT 0 NOT NULL,
  spend_cents integer DEFAULT 0 NOT NULL,
  clicks integer DEFAULT 0 NOT NULL,
  impressions integer DEFAULT 0 NOT NULL,
  conversions integer DEFAULT 0 NOT NULL,
  data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS channel text DEFAULT 'meta'::text NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS status text DEFAULT 'active'::text NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS daily_budget_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS spend_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS clicks integer DEFAULT 0 NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS impressions integer DEFAULT 0 NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS conversions integer DEFAULT 0 NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaigns TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaigns TO authenticated;
GRANT ALL ON TABLE public.campaigns TO service_role;

-- [Nível 3] public.cerebro_indice (18 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.cerebro_indice (
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  status text DEFAULT 'idle'::text NOT NULL,
  last_commit_sha text,
  tree_etag text,
  files_total integer DEFAULT 0 NOT NULL,
  files_indexed integer DEFAULT 0 NOT NULL,
  files_pending integer DEFAULT 0 NOT NULL,
  chunks integer DEFAULT 0 NOT NULL,
  last_run_files integer DEFAULT 0 NOT NULL,
  last_run_deleted integer DEFAULT 0 NOT NULL,
  ignored jsonb DEFAULT '[]'::jsonb NOT NULL,
  suspicious jsonb DEFAULT '[]'::jsonb NOT NULL,
  started_at timestamp with time zone,
  indexed_at timestamp with time zone,
  error text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS status text DEFAULT 'idle'::text NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS last_commit_sha text;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS tree_etag text;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS files_total integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS files_indexed integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS files_pending integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS chunks integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS last_run_files integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS last_run_deleted integer DEFAULT 0 NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS ignored jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS suspicious jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS started_at timestamp with time zone;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS indexed_at timestamp with time zone;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS error text;
ALTER TABLE public.cerebro_indice ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cerebro_indice TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cerebro_indice TO authenticated;
GRANT ALL ON TABLE public.cerebro_indice TO service_role;

-- [Nível 3] public.cerebro_trechos (12 colunas | linhas na origem: 4011)
CREATE TABLE IF NOT EXISTS public.cerebro_trechos (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  path text NOT NULL,
  file_sha text NOT NULL,
  chunk_no integer NOT NULL,
  line_start integer NOT NULL,
  line_end integer NOT NULL,
  content text NOT NULL,
  tsv tsvector GENERATED ALWAYS AS (((setweight(to_tsvector('simple'::regconfig, regexp_replace(path, '[/._-]'::text, ' '::text, 'g'::text)), 'A'::"char") || to_tsvector('portuguese'::regconfig, content)) || to_tsvector('simple'::regconfig, content))) STORED,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS path text; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS file_sha text; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS chunk_no integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS line_start integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS line_end integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS content text; -- NOT NULL na origem (sem default)
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS tsv tsvector GENERATED ALWAYS AS (((setweight(to_tsvector('simple'::regconfig, regexp_replace(path, '[/._-]'::text, ' '::text, 'g'::text)), 'A'::"char") || to_tsvector('portuguese'::regconfig, content)) || to_tsvector('simple'::regconfig, content))) STORED;
ALTER TABLE public.cerebro_trechos ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cerebro_trechos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cerebro_trechos TO authenticated;
GRANT ALL ON TABLE public.cerebro_trechos TO service_role;

-- [Nível 3] public.commerce_audit_events (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.commerce_audit_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  entity text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  origin text NOT NULL,
  actor_user_id uuid,
  safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS entity text; -- NOT NULL na origem (sem default)
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS entity_id uuid;
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS origin text; -- NOT NULL na origem (sem default)
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS actor_user_id uuid;
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.commerce_audit_events ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.commerce_audit_events TO anon;
GRANT SELECT ON TABLE public.commerce_audit_events TO authenticated;
GRANT ALL ON TABLE public.commerce_audit_events TO service_role;

-- [Nível 3] public.commerce_settings (4 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.commerce_settings (
  project_id uuid NOT NULL,
  seller_currency text,
  affiliate_refund_window_days integer,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.commerce_settings ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.commerce_settings ADD COLUMN IF NOT EXISTS seller_currency text;
ALTER TABLE public.commerce_settings ADD COLUMN IF NOT EXISTS affiliate_refund_window_days integer;
ALTER TABLE public.commerce_settings ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.commerce_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.commerce_settings TO authenticated;
GRANT ALL ON TABLE public.commerce_settings TO service_role;

-- [Nível 3] public.creator_projects (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.creator_projects (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  status text DEFAULT 'draft'::text NOT NULL,
  format text DEFAULT '9:16 Reels'::text NOT NULL,
  preset text DEFAULT 'Cinematográfico'::text NOT NULL,
  hook text DEFAULT ''::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  timeline jsonb DEFAULT '{}'::jsonb NOT NULL,
  aspect text DEFAULT '9:16'::text NOT NULL,
  kind text DEFAULT 'video'::text NOT NULL
);
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS format text DEFAULT '9:16 Reels'::text NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS preset text DEFAULT 'Cinematográfico'::text NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS hook text DEFAULT ''::text NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS timeline jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS aspect text DEFAULT '9:16'::text NOT NULL;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS kind text DEFAULT 'video'::text NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_projects TO authenticated;
GRANT ALL ON TABLE public.creator_projects TO service_role;

-- [Nível 3] public.crm_message_templates (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.crm_message_templates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  channel text NOT NULL,
  subject text,
  body text NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS channel text; -- NOT NULL na origem (sem default)
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS subject text;
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS body text; -- NOT NULL na origem (sem default)
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.crm_message_templates ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.crm_message_templates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.crm_message_templates TO authenticated;
GRANT ALL ON TABLE public.crm_message_templates TO service_role;

-- [Nível 3] public.custom_funnels (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.custom_funnels (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  window_days integer DEFAULT 30 NOT NULL,
  steps jsonb NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS window_days integer DEFAULT 30 NOT NULL;
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS steps jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.custom_funnels ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.custom_funnels TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.custom_funnels TO authenticated;
GRANT ALL ON TABLE public.custom_funnels TO service_role;

-- [Nível 3] public.customers (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  email text,
  name text,
  phone text,
  first_source text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  stage text DEFAULT 'lead'::text NOT NULL,
  tags text[] DEFAULT '{}'::text[] NOT NULL,
  notes text,
  consent_status text DEFAULT 'unknown'::text NOT NULL,
  consent_source text,
  consent_at timestamp with time zone,
  entry_mode text DEFAULT 'MANUAL'::text NOT NULL,
  created_by uuid,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS first_source text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS stage text DEFAULT 'lead'::text NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS consent_status text DEFAULT 'unknown'::text NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS consent_source text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS consent_at timestamp with time zone;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS entry_mode text DEFAULT 'MANUAL'::text NOT NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customers TO authenticated;
GRANT ALL ON TABLE public.customers TO service_role;

-- [Nível 3] public.fx_rates (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.fx_rates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  base_currency text NOT NULL,
  quote_currency text NOT NULL,
  rate numeric(20,10) NOT NULL,
  source text NOT NULL,
  observed_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS base_currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS quote_currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS rate numeric(20,10); -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS observed_at timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.fx_rates ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fx_rates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fx_rates TO authenticated;
GRANT ALL ON TABLE public.fx_rates TO service_role;

-- [Nível 3] public.github_brain_connections (16 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.github_brain_connections (
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  repository text NOT NULL,
  level smallint DEFAULT 1 NOT NULL,
  status text DEFAULT 'saved'::text NOT NULL,
  default_branch text,
  expires_at timestamp with time zone,
  last_test_at timestamp with time zone,
  last_test jsonb DEFAULT '{}'::jsonb NOT NULL,
  rate_limit integer,
  rate_remaining integer,
  rate_reset_at timestamp with time zone,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS repository text; -- NOT NULL na origem (sem default)
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS level smallint DEFAULT 1 NOT NULL;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS status text DEFAULT 'saved'::text NOT NULL;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS default_branch text;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS last_test_at timestamp with time zone;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS last_test jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS rate_limit integer;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS rate_remaining integer;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS rate_reset_at timestamp with time zone;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.github_brain_connections ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.github_brain_connections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.github_brain_connections TO authenticated;
GRANT ALL ON TABLE public.github_brain_connections TO service_role;

-- [Nível 3] public.ia_ferramentas_log (10 colunas | linhas na origem: 830)
CREATE TABLE IF NOT EXISTS public.ia_ferramentas_log (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  user_id uuid,
  tool text NOT NULL,
  input_summary text DEFAULT ''::text NOT NULL,
  result text DEFAULT ''::text NOT NULL,
  ok boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS tool text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS input_summary text DEFAULT ''::text NOT NULL;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS result text DEFAULT ''::text NOT NULL;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS ok boolean DEFAULT true NOT NULL;
ALTER TABLE public.ia_ferramentas_log ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ia_ferramentas_log TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ia_ferramentas_log TO authenticated;
GRANT ALL ON TABLE public.ia_ferramentas_log TO service_role;

-- [Nível 3] public.idea_batches (13 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.idea_batches (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  date_keys text[] NOT NULL,
  quantity integer NOT NULL,
  audience text NOT NULL,
  focus text,
  provider text,
  mode text DEFAULT 'ia'::text NOT NULL,
  created_count integer DEFAULT 0 NOT NULL,
  duplicates integer DEFAULT 0 NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS date_keys text[]; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS quantity integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS audience text; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS focus text;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS mode text DEFAULT 'ia'::text NOT NULL;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS created_count integer DEFAULT 0 NOT NULL;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS duplicates integer DEFAULT 0 NOT NULL;
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.idea_batches ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.idea_batches TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.idea_batches TO authenticated;
GRANT ALL ON TABLE public.idea_batches TO service_role;

-- [Nível 3] public.inbound_webhook_endpoints (10 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.inbound_webhook_endpoints (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  label text NOT NULL,
  active boolean DEFAULT true NOT NULL,
  secret_hint text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  last_event_at timestamp with time zone,
  disabled_at timestamp with time zone
);
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS label text; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS secret_hint text;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS last_event_at timestamp with time zone;
ALTER TABLE public.inbound_webhook_endpoints ADD COLUMN IF NOT EXISTS disabled_at timestamp with time zone;
GRANT SELECT ON TABLE public.inbound_webhook_endpoints TO authenticated;
GRANT ALL ON TABLE public.inbound_webhook_endpoints TO service_role;

-- [Nível 3] public.income_opportunities (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.income_opportunities (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  name text NOT NULL,
  kind text DEFAULT 'afiliado'::text NOT NULL,
  source_url text,
  commission_text text,
  payout_terms text,
  notes text,
  red_flags jsonb DEFAULT '{}'::jsonb NOT NULL,
  risk_level text DEFAULT 'nao_avaliado'::text NOT NULL,
  status text DEFAULT 'investigar'::text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS kind text DEFAULT 'afiliado'::text NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS commission_text text;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS payout_terms text;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS red_flags jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS risk_level text DEFAULT 'nao_avaliado'::text NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS status text DEFAULT 'investigar'::text NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.income_opportunities ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.income_opportunities TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.income_opportunities TO authenticated;
GRANT ALL ON TABLE public.income_opportunities TO service_role;

-- [Nível 3] public.infra_estado (8 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.infra_estado (
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  provedor text NOT NULL,
  assinatura text NOT NULL,
  estado jsonb DEFAULT '{}'::jsonb NOT NULL,
  selo text DEFAULT 'OBSERVADO'::text NOT NULL,
  verificado_em timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS provedor text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS assinatura text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS estado jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS selo text DEFAULT 'OBSERVADO'::text NOT NULL;
ALTER TABLE public.infra_estado ADD COLUMN IF NOT EXISTS verificado_em timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.infra_estado TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.infra_estado TO authenticated;
GRANT ALL ON TABLE public.infra_estado TO service_role;

-- [Nível 3] public.infra_eventos (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.infra_eventos (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid,
  organization_id uuid,
  provedor text NOT NULL,
  tipo text NOT NULL,
  severidade text DEFAULT 'atencao'::text NOT NULL,
  titulo text NOT NULL,
  resumo_redigido text DEFAULT ''::text NOT NULL,
  ref_externa text NOT NULL,
  selo text DEFAULT 'OBSERVADO'::text NOT NULL,
  ocorrido_em timestamp with time zone DEFAULT now() NOT NULL,
  coletado_em timestamp with time zone DEFAULT now() NOT NULL,
  mostrado_em timestamp with time zone,
  lido_em timestamp with time zone,
  silenciado_em timestamp with time zone
);
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS workspace_id uuid;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS provedor text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS tipo text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS severidade text DEFAULT 'atencao'::text NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS titulo text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS resumo_redigido text DEFAULT ''::text NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS ref_externa text; -- NOT NULL na origem (sem default)
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS selo text DEFAULT 'OBSERVADO'::text NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS ocorrido_em timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS coletado_em timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS mostrado_em timestamp with time zone;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS lido_em timestamp with time zone;
ALTER TABLE public.infra_eventos ADD COLUMN IF NOT EXISTS silenciado_em timestamp with time zone;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.infra_eventos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.infra_eventos TO authenticated;
GRANT ALL ON TABLE public.infra_eventos TO service_role;

-- [Nível 3] public.integration_connections (24 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.integration_connections (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  provider_id text NOT NULL,
  provider_account_id text NOT NULL,
  account_name text,
  status text DEFAULT 'connected'::text NOT NULL,
  scopes text[] DEFAULT '{}'::text[] NOT NULL,
  token_type text DEFAULT 'Bearer'::text NOT NULL,
  access_token_ciphertext text NOT NULL,
  refresh_token_ciphertext text,
  access_token_expires_at timestamp with time zone,
  refresh_token_expires_at timestamp with time zone,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  last_error text,
  last_verified_at timestamp with time zone,
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  refresh_attempts integer DEFAULT 0 NOT NULL,
  next_refresh_at timestamp with time zone,
  last_refresh_at timestamp with time zone,
  last_sync_at timestamp with time zone,
  sync_status text DEFAULT 'never'::text NOT NULL
);
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS provider_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS provider_account_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS account_name text;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS status text DEFAULT 'connected'::text NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS scopes text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS token_type text DEFAULT 'Bearer'::text NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS access_token_ciphertext text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS refresh_token_ciphertext text;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS access_token_expires_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS refresh_token_expires_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS last_error text;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS last_verified_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS created_by uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS refresh_attempts integer DEFAULT 0 NOT NULL;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS next_refresh_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS last_refresh_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS last_sync_at timestamp with time zone;
ALTER TABLE public.integration_connections ADD COLUMN IF NOT EXISTS sync_status text DEFAULT 'never'::text NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_connections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_connections TO authenticated;
GRANT ALL ON TABLE public.integration_connections TO service_role;

-- [Nível 3] public.integration_oauth_states (11 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.integration_oauth_states (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  provider_id text NOT NULL,
  state_hash text NOT NULL,
  code_verifier_ciphertext text,
  requested_scopes text[] DEFAULT '{}'::text[] NOT NULL,
  redirect_uri text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  consumed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS user_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS provider_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS state_hash text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS code_verifier_ciphertext text;
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS requested_scopes text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS redirect_uri text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS consumed_at timestamp with time zone;
ALTER TABLE public.integration_oauth_states ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_oauth_states TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_oauth_states TO authenticated;
GRANT ALL ON TABLE public.integration_oauth_states TO service_role;

-- [Nível 3] public.integrations (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.integrations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  category text DEFAULT 'other'::text NOT NULL,
  status text DEFAULT 'disconnected'::text NOT NULL,
  config jsonb DEFAULT '{}'::jsonb NOT NULL,
  last_sync_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS category text DEFAULT 'other'::text NOT NULL;
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS status text DEFAULT 'disconnected'::text NOT NULL;
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS config jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS last_sync_at timestamp with time zone;
ALTER TABLE public.integrations ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integrations TO authenticated;
GRANT ALL ON TABLE public.integrations TO service_role;

-- [Nível 3] public.ninja_ai_audit (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_ai_audit (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid,
  provider text,
  interaction_type text NOT NULL,
  prompt_sanitized text,
  response_summary text,
  source_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  suggested_action text,
  applied boolean DEFAULT false NOT NULL,
  tool_name text,
  tool_allowed boolean DEFAULT false NOT NULL,
  tokens_in integer,
  tokens_out integer,
  cost_cents integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS interaction_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS prompt_sanitized text;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS response_summary text;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS source_ids jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS suggested_action text;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS applied boolean DEFAULT false NOT NULL;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS tool_name text;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS tool_allowed boolean DEFAULT false NOT NULL;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS tokens_in integer;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS tokens_out integer;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS cost_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_audit ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_audit TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_audit TO authenticated;
GRANT ALL ON TABLE public.ninja_ai_audit TO service_role;

-- [Nível 3] public.ninja_ai_chat_messages (7 colunas | linhas na origem: 79)
CREATE TABLE IF NOT EXISTS public.ninja_ai_chat_messages (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  message_id text NOT NULL,
  role text NOT NULL,
  parts jsonb DEFAULT '[]'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS user_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS message_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS role text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS parts jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.ninja_ai_chat_messages ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_chat_messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_chat_messages TO authenticated;
GRANT ALL ON TABLE public.ninja_ai_chat_messages TO service_role;

-- [Nível 3] public.ninja_ai_governance (10 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_ai_governance (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  autopilot_modules jsonb DEFAULT '{}'::jsonb NOT NULL,
  demo_mode boolean DEFAULT false NOT NULL,
  provider text,
  monthly_budget_cents integer DEFAULT 0 NOT NULL,
  alert_threshold_percent integer DEFAULT 80 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  sales_auto_publish boolean DEFAULT false NOT NULL
);
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS autopilot_modules jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS demo_mode boolean DEFAULT false NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS monthly_budget_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS alert_threshold_percent integer DEFAULT 80 NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.ninja_ai_governance ADD COLUMN IF NOT EXISTS sales_auto_publish boolean DEFAULT false NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_governance TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_governance TO authenticated;
GRANT ALL ON TABLE public.ninja_ai_governance TO service_role;

-- [Nível 3] public.ninja_ai_usage (10 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_ai_usage (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  requests integer DEFAULT 0 NOT NULL,
  tokens_in integer DEFAULT 0 NOT NULL,
  tokens_out integer DEFAULT 0 NOT NULL,
  cost_cents integer DEFAULT 0 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS period_start date; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS period_end date; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS requests integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS tokens_in integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS tokens_out integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS cost_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.ninja_ai_usage ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_usage TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_ai_usage TO authenticated;
GRANT ALL ON TABLE public.ninja_ai_usage TO service_role;

-- [Nível 3] public.ninja_api_idempotency (6 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_api_idempotency (
  project_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  request_hash text NOT NULL,
  response_status integer NOT NULL,
  response_body jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS idempotency_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS request_hash text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS response_status integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS response_body jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ninja_api_idempotency ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_idempotency TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_idempotency TO authenticated;
GRANT ALL ON TABLE public.ninja_api_idempotency TO service_role;

-- [Nível 3] public.ninja_api_keys (11 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.ninja_api_keys (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  key_prefix text NOT NULL,
  key_hash text NOT NULL,
  scopes text[] NOT NULL,
  expires_at timestamp with time zone,
  revoked_at timestamp with time zone,
  last_used_at timestamp with time zone,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS key_prefix text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS key_hash text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS scopes text[]; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone;
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS revoked_at timestamp with time zone;
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS last_used_at timestamp with time zone;
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.ninja_api_keys ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_keys TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_keys TO authenticated;
GRANT ALL ON TABLE public.ninja_api_keys TO service_role;

-- [Nível 3] public.ninja_autopilot_audit (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_autopilot_audit (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  module_key text NOT NULL,
  rule_id text NOT NULL,
  authorized_by uuid,
  authorized_at timestamp with time zone,
  action_name text NOT NULL,
  action_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  executed_at timestamp with time zone DEFAULT now() NOT NULL,
  changed_summary text,
  success boolean DEFAULT false NOT NULL,
  error text
);
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS module_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS rule_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS authorized_by uuid;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS authorized_at timestamp with time zone;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS action_name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS action_payload jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS executed_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS changed_summary text;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS success boolean DEFAULT false NOT NULL;
ALTER TABLE public.ninja_autopilot_audit ADD COLUMN IF NOT EXISTS error text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_autopilot_audit TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_autopilot_audit TO authenticated;
GRANT ALL ON TABLE public.ninja_autopilot_audit TO service_role;

-- [Nível 3] public.ninja_fraud_alerts (10 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ninja_fraud_alerts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  buyer_fingerprint text,
  reason_code text NOT NULL,
  evidence jsonb DEFAULT '{}'::jsonb NOT NULL,
  severity text DEFAULT 'medium'::text NOT NULL,
  status text DEFAULT 'review_required'::text NOT NULL,
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS project_id uuid;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS buyer_fingerprint text;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS reason_code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS evidence jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS severity text DEFAULT 'medium'::text NOT NULL;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS status text DEFAULT 'review_required'::text NOT NULL;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS reviewed_by uuid;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS reviewed_at timestamp with time zone;
ALTER TABLE public.ninja_fraud_alerts ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_fraud_alerts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_fraud_alerts TO authenticated;
GRANT ALL ON TABLE public.ninja_fraud_alerts TO service_role;

-- [Nível 3] public.ninja_security_audit (11 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.ninja_security_audit (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  actor_user_id uuid,
  project_id uuid,
  action text NOT NULL,
  target_type text,
  target_id text,
  ip inet,
  user_agent text,
  request_id text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS actor_user_id uuid;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS project_id uuid;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS target_type text;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS target_id text;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS ip inet;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS user_agent text;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS request_id text;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ninja_security_audit ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_security_audit TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_security_audit TO authenticated;
GRANT ALL ON TABLE public.ninja_security_audit TO service_role;

-- [Nível 3] public.notification_preferences (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid DEFAULT auth.uid() NOT NULL,
  category text NOT NULL,
  panel boolean DEFAULT true NOT NULL,
  min_severity text DEFAULT 'info'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() NOT NULL;
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS category text; -- NOT NULL na origem (sem default)
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS panel boolean DEFAULT true NOT NULL;
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS min_severity text DEFAULT 'info'::text NOT NULL;
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.notification_preferences ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notification_preferences TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notification_preferences TO authenticated;
GRANT ALL ON TABLE public.notification_preferences TO service_role;

-- [Nível 3] public.operating_costs (14 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.operating_costs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  name text NOT NULL,
  category text DEFAULT 'ferramenta'::text NOT NULL,
  amount_cents bigint NOT NULL,
  currency text DEFAULT 'BRL'::text NOT NULL,
  recurrence text DEFAULT 'mensal'::text NOT NULL,
  starts_on date DEFAULT CURRENT_DATE NOT NULL,
  ends_on date,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS category text DEFAULT 'ferramenta'::text NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS amount_cents bigint; -- NOT NULL na origem (sem default)
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS currency text DEFAULT 'BRL'::text NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS recurrence text DEFAULT 'mensal'::text NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS starts_on date DEFAULT CURRENT_DATE NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS ends_on date;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.operating_costs ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.operating_costs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.operating_costs TO authenticated;
GRANT ALL ON TABLE public.operating_costs TO service_role;

-- [Nível 3] public.organic_groups (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.organic_groups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  niche text NOT NULL,
  rules_note text,
  allows_links boolean DEFAULT true NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS url text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS niche text; -- NOT NULL na origem (sem default)
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS rules_note text;
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS allows_links boolean DEFAULT true NOT NULL;
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.organic_groups ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organic_groups TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organic_groups TO authenticated;
GRANT ALL ON TABLE public.organic_groups TO service_role;

-- [Nível 3] public.payment_provider_setups (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.payment_provider_setups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  mode text DEFAULT 'sandbox'::text NOT NULL,
  status text DEFAULT 'not_configured'::text NOT NULL,
  account_reference text,
  webhook_url text,
  notes text,
  required_secret_names text[] DEFAULT '{}'::text[] NOT NULL,
  last_verified_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS mode text DEFAULT 'sandbox'::text NOT NULL;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS status text DEFAULT 'not_configured'::text NOT NULL;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS account_reference text;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS webhook_url text;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS required_secret_names text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS last_verified_at timestamp with time zone;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.payment_provider_setups ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_provider_setups TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_provider_setups TO authenticated;
GRANT ALL ON TABLE public.payment_provider_setups TO service_role;

-- [Nível 3] public.plugin_permissions (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.plugin_permissions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  plugin_id text NOT NULL,
  permissions text[] DEFAULT '{}'::text[] NOT NULL,
  updated_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS plugin_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS permissions text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS updated_by uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.plugin_permissions ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.plugin_permissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.plugin_permissions TO authenticated;
GRANT ALL ON TABLE public.plugin_permissions TO service_role;

-- [Nível 3] public.product_research_jobs (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_research_jobs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  query text NOT NULL,
  country text,
  method text NOT NULL,
  sources text[] DEFAULT '{}'::text[] NOT NULL,
  found integer DEFAULT 0 NOT NULL,
  imported integer DEFAULT 0 NOT NULL,
  duplicates integer DEFAULT 0 NOT NULL,
  blocked_rights integer DEFAULT 0 NOT NULL,
  errors jsonb DEFAULT '[]'::jsonb NOT NULL,
  needs_review boolean DEFAULT true NOT NULL,
  result jsonb,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS query text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS method text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS sources text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS found integer DEFAULT 0 NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS imported integer DEFAULT 0 NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS duplicates integer DEFAULT 0 NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS blocked_rights integer DEFAULT 0 NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS errors jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS needs_review boolean DEFAULT true NOT NULL;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS result jsonb;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_research_jobs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_research_jobs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_research_jobs TO authenticated;
GRANT ALL ON TABLE public.product_research_jobs TO service_role;

-- [Nível 3] public.products (11 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  type text DEFAULT 'digital'::text NOT NULL,
  description text,
  status text DEFAULT 'draft'::text NOT NULL,
  price_cents integer DEFAULT 0 NOT NULL,
  currency text DEFAULT 'BRL'::text NOT NULL,
  cost_cents integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  affiliate_refund_window_days integer
);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS type text DEFAULT 'digital'::text NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS currency text DEFAULT 'BRL'::text NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS cost_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS affiliate_refund_window_days integer;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;
GRANT ALL ON TABLE public.products TO service_role;

-- [Nível 3] public.radar_custom_dates (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.radar_custom_dates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  country_code text NOT NULL,
  date date NOT NULL,
  name text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS country_code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS date date; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.radar_custom_dates ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_custom_dates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_custom_dates TO authenticated;
GRANT ALL ON TABLE public.radar_custom_dates TO service_role;

-- [Nível 3] public.radar_risk_ceilings (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.radar_risk_ceilings (
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  max_test_cost_cents integer NOT NULL,
  currency text NOT NULL,
  updated_by uuid DEFAULT auth.uid(),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  daily_cap_cents integer,
  weekly_cap_cents integer,
  monthly_cap_cents integer
);
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS max_test_cost_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS updated_by uuid DEFAULT auth.uid();
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS daily_cap_cents integer;
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS weekly_cap_cents integer;
ALTER TABLE public.radar_risk_ceilings ADD COLUMN IF NOT EXISTS monthly_cap_cents integer;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_risk_ceilings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_risk_ceilings TO authenticated;
GRANT ALL ON TABLE public.radar_risk_ceilings TO service_role;

-- [Nível 3] public.seasonal_date_overrides (7 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.seasonal_date_overrides (
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  date_key text NOT NULL,
  active boolean DEFAULT true NOT NULL,
  production_days integer,
  ad_days integer,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS date_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS production_days integer;
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS ad_days integer;
ALTER TABLE public.seasonal_date_overrides ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seasonal_date_overrides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seasonal_date_overrides TO authenticated;
GRANT ALL ON TABLE public.seasonal_date_overrides TO service_role;

-- [Nível 3] public.seasonal_dates (17 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.seasonal_dates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  name text NOT NULL,
  strength text NOT NULL,
  category text DEFAULT 'Outra'::text NOT NULL,
  month integer NOT NULL,
  day integer NOT NULL,
  year integer,
  origin text DEFAULT 'manual'::text NOT NULL,
  confirmed boolean DEFAULT true NOT NULL,
  active boolean DEFAULT true NOT NULL,
  health boolean DEFAULT false NOT NULL,
  production_days integer,
  ad_days integer,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS strength text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS category text DEFAULT 'Outra'::text NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS month integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS day integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS year integer;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS origin text DEFAULT 'manual'::text NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS confirmed boolean DEFAULT true NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS health boolean DEFAULT false NOT NULL;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS production_days integer;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS ad_days integer;
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.seasonal_dates ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seasonal_dates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seasonal_dates TO authenticated;
GRANT ALL ON TABLE public.seasonal_dates TO service_role;

-- [Nível 3] public.shipping_rules (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.shipping_rules (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  country_code text NOT NULL,
  region text,
  postal_prefix text,
  method text NOT NULL,
  min_weight_grams integer DEFAULT 0 NOT NULL,
  max_weight_grams integer,
  min_order_cents integer DEFAULT 0 NOT NULL,
  max_order_cents integer,
  currency text NOT NULL,
  price_cents integer NOT NULL,
  active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS country_code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS postal_prefix text;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS method text; -- NOT NULL na origem (sem default)
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS min_weight_grams integer DEFAULT 0 NOT NULL;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS max_weight_grams integer;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS min_order_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS max_order_cents integer;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS price_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.shipping_rules ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shipping_rules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shipping_rules TO authenticated;
GRANT ALL ON TABLE public.shipping_rules TO service_role;

-- [Nível 3] public.sites (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.sites (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  base_url text NOT NULL,
  last_check_at timestamp with time zone,
  last_check jsonb,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS base_url text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS last_check_at timestamp with time zone;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS last_check jsonb;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sites TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sites TO authenticated;
GRANT ALL ON TABLE public.sites TO service_role;

-- [Nível 3] public.taste_settings (6 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.taste_settings (
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  paused boolean DEFAULT false NOT NULL,
  reset_at timestamp with time zone,
  forgotten text[] DEFAULT '{}'::text[] NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS paused boolean DEFAULT false NOT NULL;
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS reset_at timestamp with time zone;
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS forgotten text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.taste_settings ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.taste_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.taste_settings TO authenticated;
GRANT ALL ON TABLE public.taste_settings TO service_role;

-- [Nível 3] public.tax_rules (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.tax_rules (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  country_code text NOT NULL,
  region text,
  name text NOT NULL,
  rate_bps integer,
  fixed_cents integer,
  currency text,
  min_order_cents integer DEFAULT 0 NOT NULL,
  max_order_cents integer,
  valid_from date NOT NULL,
  valid_until date,
  source_note text NOT NULL,
  active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS country_code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS rate_bps integer;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS fixed_cents integer;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS min_order_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS max_order_cents integer;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS valid_from date; -- NOT NULL na origem (sem default)
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS valid_until date;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS source_note text; -- NOT NULL na origem (sem default)
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.tax_rules ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tax_rules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tax_rules TO authenticated;
GRANT ALL ON TABLE public.tax_rules TO service_role;

-- [Nível 3] public.tracking_events (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.tracking_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  event_name text NOT NULL,
  event_id text,
  visitor_id text,
  session_id text,
  url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  value_cents integer,
  properties jsonb DEFAULT '{}'::jsonb NOT NULL,
  data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS event_name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS event_id text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS url text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS utm_source text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS utm_medium text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS utm_campaign text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS utm_term text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS utm_content text;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS value_cents integer;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS properties jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL;
ALTER TABLE public.tracking_events ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tracking_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tracking_events TO authenticated;
GRANT ALL ON TABLE public.tracking_events TO service_role;

-- [Nível 3] public.trust_policies (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.trust_policies (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  period_days integer,
  status text DEFAULT 'draft'::text NOT NULL,
  effective_from timestamp with time zone,
  effective_until timestamp with time zone,
  published_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS body text; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS period_days integer;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS effective_from timestamp with time zone;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS effective_until timestamp with time zone;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS published_at timestamp with time zone;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.trust_policies ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.trust_policies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.trust_policies TO authenticated;
GRANT ALL ON TABLE public.trust_policies TO service_role;

-- [Nível 4] public.ad_reference_items (14 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ad_reference_items (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  collection_id uuid NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  source text NOT NULL,
  library_id text,
  library_url text,
  page_name text,
  media_type text,
  platforms text[] DEFAULT '{}'::text[] NOT NULL,
  structure jsonb DEFAULT '{}'::jsonb NOT NULL,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS collection_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS library_id text;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS library_url text;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS page_name text;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS media_type text;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS platforms text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS structure jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.ad_reference_items ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_reference_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_reference_items TO authenticated;
GRANT ALL ON TABLE public.ad_reference_items TO service_role;

-- [Nível 4] public.ads_control_actions (10 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ads_control_actions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  campaign_id uuid,
  channel text NOT NULL,
  action text NOT NULL,
  reason text NOT NULL,
  evidence jsonb DEFAULT '{}'::jsonb NOT NULL,
  status text DEFAULT 'executed'::text NOT NULL,
  provider_campaign_id text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS campaign_id uuid;
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS channel text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS reason text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS evidence jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS status text DEFAULT 'executed'::text NOT NULL;
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS provider_campaign_id text;
ALTER TABLE public.ads_control_actions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ads_control_actions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ads_control_actions TO authenticated;
GRANT ALL ON TABLE public.ads_control_actions TO service_role;

-- [Nível 4] public.affiliate_partners (11 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.affiliate_partners (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  customer_id uuid,
  name text NOT NULL,
  email text,
  code text NOT NULL,
  commission_type text DEFAULT 'percentage'::text NOT NULL,
  commission_value integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS customer_id uuid;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS code text; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS commission_type text DEFAULT 'percentage'::text NOT NULL;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS commission_value integer DEFAULT 0 NOT NULL;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS status text DEFAULT 'active'::text NOT NULL;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.affiliate_partners ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.affiliate_partners TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.affiliate_partners TO authenticated;
GRANT ALL ON TABLE public.affiliate_partners TO service_role;

-- [Nível 4] public.campaign_drafts (19 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.campaign_drafts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  channel text NOT NULL,
  objective text NOT NULL,
  product_id uuid,
  landing_url text,
  countries text[] DEFAULT '{}'::text[] NOT NULL,
  daily_budget_cents integer,
  currency text,
  audience_note text,
  keywords text[] DEFAULT '{}'::text[] NOT NULL,
  headlines text[] DEFAULT '{}'::text[] NOT NULL,
  descriptions text[] DEFAULT '{}'::text[] NOT NULL,
  prequal jsonb,
  prequal_at timestamp with time zone,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS channel text; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS objective text; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS landing_url text;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS countries text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS daily_budget_cents integer;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS audience_note text;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS keywords text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS headlines text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS descriptions text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS prequal jsonb;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS prequal_at timestamp with time zone;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.campaign_drafts ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_drafts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_drafts TO authenticated;
GRANT ALL ON TABLE public.campaign_drafts TO service_role;

-- [Nível 4] public.campaign_guardrails (13 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.campaign_guardrails (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  campaign_id uuid NOT NULL,
  max_daily_spend_cents integer,
  max_total_spend_cents integer,
  auto_pause_on_limit boolean DEFAULT true NOT NULL,
  auto_scale_enabled boolean DEFAULT false NOT NULL,
  scale_min_roas numeric(12,4),
  scale_step_percent numeric(8,4) DEFAULT 20 NOT NULL,
  max_daily_budget_cents integer,
  min_daily_budget_cents integer DEFAULT 100 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS campaign_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS max_daily_spend_cents integer;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS max_total_spend_cents integer;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS auto_pause_on_limit boolean DEFAULT true NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS auto_scale_enabled boolean DEFAULT false NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS scale_min_roas numeric(12,4);
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS scale_step_percent numeric(8,4) DEFAULT 20 NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS max_daily_budget_cents integer;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS min_daily_budget_cents integer DEFAULT 100 NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.campaign_guardrails ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_guardrails TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaign_guardrails TO authenticated;
GRANT ALL ON TABLE public.campaign_guardrails TO service_role;

-- [Nível 4] public.creator_assets (12 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.creator_assets (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  creator_project_id uuid,
  name text NOT NULL,
  asset_type text NOT NULL,
  storage_path text,
  source text DEFAULT 'upload'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  product_id uuid,
  usage_rights text DEFAULT 'nao_informado'::text NOT NULL,
  rights_note text
);
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS creator_project_id uuid;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS asset_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS storage_path text;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS source text DEFAULT 'upload'::text NOT NULL;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS usage_rights text DEFAULT 'nao_informado'::text NOT NULL;
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS rights_note text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_assets TO authenticated;
GRANT ALL ON TABLE public.creator_assets TO service_role;

-- [Nível 4] public.creator_renders (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.creator_renders (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  creator_project_id uuid,
  status text DEFAULT 'draft'::text NOT NULL,
  provider text,
  output_url text,
  error_code text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS creator_project_id uuid;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS output_url text;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS error_code text;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.creator_renders ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_renders TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_renders TO authenticated;
GRANT ALL ON TABLE public.creator_renders TO service_role;

-- [Nível 4] public.customer_interactions (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.customer_interactions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  customer_id uuid NOT NULL,
  project_id uuid NOT NULL,
  kind text NOT NULL,
  body text NOT NULL,
  occurred_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS customer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS body text; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS occurred_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.customer_interactions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_interactions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_interactions TO authenticated;
GRANT ALL ON TABLE public.customer_interactions TO service_role;

-- [Nível 4] public.daily_metrics (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.daily_metrics (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  campaign_id uuid NOT NULL,
  channel text NOT NULL,
  metric_date date NOT NULL,
  spend_cents integer DEFAULT 0 NOT NULL,
  impressions integer DEFAULT 0 NOT NULL,
  clicks integer DEFAULT 0 NOT NULL,
  conversions integer DEFAULT 0 NOT NULL,
  revenue_cents integer,
  source_observed_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS campaign_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS channel text; -- NOT NULL na origem (sem default)
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS metric_date date; -- NOT NULL na origem (sem default)
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS spend_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS impressions integer DEFAULT 0 NOT NULL;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS clicks integer DEFAULT 0 NOT NULL;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS conversions integer DEFAULT 0 NOT NULL;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS revenue_cents integer;
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS source_observed_at timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.daily_metrics ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.daily_metrics TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.daily_metrics TO authenticated;
GRANT ALL ON TABLE public.daily_metrics TO service_role;

-- [Nível 4] public.experiments (17 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.experiments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  hypothesis text,
  source text NOT NULL,
  variant_a_label text DEFAULT 'A'::text NOT NULL,
  variant_b_label text DEFAULT 'B'::text NOT NULL,
  campaign_a_id uuid,
  campaign_b_id uuid,
  min_sample_per_variant integer DEFAULT 100 NOT NULL,
  status text DEFAULT 'running'::text NOT NULL,
  started_on date DEFAULT CURRENT_DATE NOT NULL,
  ended_on date,
  decision_note text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS hypothesis text;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS variant_a_label text DEFAULT 'A'::text NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS variant_b_label text DEFAULT 'B'::text NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS campaign_a_id uuid;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS campaign_b_id uuid;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS min_sample_per_variant integer DEFAULT 100 NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS status text DEFAULT 'running'::text NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS started_on date DEFAULT CURRENT_DATE NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS ended_on date;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS decision_note text;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.experiments ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.experiments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.experiments TO authenticated;
GRANT ALL ON TABLE public.experiments TO service_role;

-- [Nível 4] public.factory_memory_items (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.factory_memory_items (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  product_id uuid,
  kind text NOT NULL,
  name text NOT NULL,
  details text DEFAULT ''::text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS details text DEFAULT ''::text NOT NULL;
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.factory_memory_items ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.factory_memory_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.factory_memory_items TO authenticated;
GRANT ALL ON TABLE public.factory_memory_items TO service_role;

-- [Nível 4] public.fila_publicacao_organica (14 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.fila_publicacao_organica (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  via_utilizada via_google NOT NULL,
  conta_conectada_id uuid,
  payload_dados jsonb NOT NULL,
  agendado_para timestamp with time zone NOT NULL,
  status_atual status_publicacao DEFAULT 'aguardando'::status_publicacao NOT NULL,
  tentativas integer DEFAULT 0 NOT NULL,
  log_erro text,
  google_resource_id character varying(500),
  criado_por uuid NOT NULL,
  ultima_atualizacao timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS via_utilizada via_google; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS conta_conectada_id uuid;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS payload_dados jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS agendado_para timestamp with time zone; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS status_atual status_publicacao DEFAULT 'aguardando'::status_publicacao NOT NULL;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS tentativas integer DEFAULT 0 NOT NULL;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS log_erro text;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS google_resource_id character varying(500);
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS criado_por uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS ultima_atualizacao timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.fila_publicacao_organica ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fila_publicacao_organica TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fila_publicacao_organica TO authenticated;
GRANT ALL ON TABLE public.fila_publicacao_organica TO service_role;

-- [Nível 4] public.github_brain_secrets (3 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.github_brain_secrets (
  project_id uuid NOT NULL,
  token_ciphertext text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.github_brain_secrets ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.github_brain_secrets ADD COLUMN IF NOT EXISTS token_ciphertext text; -- NOT NULL na origem (sem default)
ALTER TABLE public.github_brain_secrets ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.github_brain_secrets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.github_brain_secrets TO authenticated;
GRANT ALL ON TABLE public.github_brain_secrets TO service_role;

-- [Nível 4] public.inbound_webhook_events (10 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.inbound_webhook_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  endpoint_id uuid NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  event_key text NOT NULL,
  event_type text,
  is_test boolean DEFAULT false NOT NULL,
  signed boolean DEFAULT false NOT NULL,
  summary jsonb DEFAULT '{}'::jsonb NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS endpoint_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS event_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS event_type text;
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS is_test boolean DEFAULT false NOT NULL;
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS signed boolean DEFAULT false NOT NULL;
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS summary jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.inbound_webhook_events ADD COLUMN IF NOT EXISTS received_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.inbound_webhook_events TO authenticated;
GRANT ALL ON TABLE public.inbound_webhook_events TO service_role;

-- [Nível 4] public.inbound_webhook_secrets (3 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.inbound_webhook_secrets (
  endpoint_id uuid NOT NULL,
  secret text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.inbound_webhook_secrets ADD COLUMN IF NOT EXISTS endpoint_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_secrets ADD COLUMN IF NOT EXISTS secret text; -- NOT NULL na origem (sem default)
ALTER TABLE public.inbound_webhook_secrets ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT ALL ON TABLE public.inbound_webhook_secrets TO service_role;

-- [Nível 4] public.integration_audit_logs (10 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.integration_audit_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  connection_id uuid,
  actor_user_id uuid,
  provider_id text NOT NULL,
  action text NOT NULL,
  outcome text NOT NULL,
  safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS connection_id uuid;
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS actor_user_id uuid;
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS provider_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS outcome text; -- NOT NULL na origem (sem default)
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.integration_audit_logs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_audit_logs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.integration_audit_logs TO authenticated;
GRANT ALL ON TABLE public.integration_audit_logs TO service_role;

-- [Nível 4] public.market_radar_offers (27 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.market_radar_offers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  offer_key text NOT NULL,
  offer_name text NOT NULL,
  offer_type text NOT NULL,
  country_code text,
  source text NOT NULL,
  source_url text,
  first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
  last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
  trend text DEFAULT 'ESTÁVEL'::text NOT NULL,
  trend_score numeric(8,4),
  trend_basis text DEFAULT 'SEM_BASE_TEMPORAL'::text NOT NULL,
  analysis_summary text,
  recommendation jsonb DEFAULT '{}'::jsonb NOT NULL,
  saturation_index numeric(8,4),
  saturation_status text DEFAULT 'AGUARDANDO_C4'::text NOT NULL,
  created_by uuid,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  active_distinct_ads integer,
  destination_fingerprint text,
  saturation_label text,
  structured_analysis jsonb DEFAULT '{}'::jsonb NOT NULL,
  category text,
  entry_mode text DEFAULT 'coletado'::text NOT NULL,
  saved_product_id uuid
);
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS offer_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS offer_name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS offer_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS country_code text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS first_seen_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS last_seen_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS trend text DEFAULT 'ESTÁVEL'::text NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS trend_score numeric(8,4);
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS trend_basis text DEFAULT 'SEM_BASE_TEMPORAL'::text NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS analysis_summary text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS recommendation jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS saturation_index numeric(8,4);
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS saturation_status text DEFAULT 'AGUARDANDO_C4'::text NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS active_distinct_ads integer;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS destination_fingerprint text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS saturation_label text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS structured_analysis jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS entry_mode text DEFAULT 'coletado'::text NOT NULL;
ALTER TABLE public.market_radar_offers ADD COLUMN IF NOT EXISTS saved_product_id uuid;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_radar_offers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_radar_offers TO authenticated;
GRANT ALL ON TABLE public.market_radar_offers TO service_role;

-- [Nível 4] public.media_action_logs (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.media_action_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  connection_id uuid NOT NULL,
  provider_id text NOT NULL,
  account_id text NOT NULL,
  campaign_id text,
  action text NOT NULL,
  mode text NOT NULL,
  outcome text NOT NULL,
  request_fingerprint text,
  safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  error_code text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS connection_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS provider_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS account_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS campaign_id text;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS action text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS mode text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS outcome text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS request_fingerprint text;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS safe_metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS error_code text;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.media_action_logs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_action_logs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_action_logs TO authenticated;
GRANT ALL ON TABLE public.media_action_logs TO service_role;

-- [Nível 4] public.media_control_rules (18 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.media_control_rules (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  provider_id text NOT NULL,
  connection_id uuid NOT NULL,
  account_id text NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  daily_spend_cap numeric(18,2),
  total_spend_cap numeric(18,2),
  pause_on_cap boolean DEFAULT true NOT NULL,
  min_roas numeric(18,6),
  max_cpa numeric(18,2),
  max_cpc numeric(18,2),
  max_daily_increase_percent numeric(8,2) DEFAULT 20 NOT NULL,
  require_confirmation boolean DEFAULT true NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS provider_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS connection_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS account_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS daily_spend_cap numeric(18,2);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS total_spend_cap numeric(18,2);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS pause_on_cap boolean DEFAULT true NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS min_roas numeric(18,6);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS max_cpa numeric(18,2);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS max_cpc numeric(18,2);
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS max_daily_increase_percent numeric(8,2) DEFAULT 20 NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS require_confirmation boolean DEFAULT true NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.media_control_rules ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_control_rules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_control_rules TO authenticated;
GRANT ALL ON TABLE public.media_control_rules TO service_role;

-- [Nível 4] public.ninja_api_audit (8 colunas | linhas na origem: 8)
CREATE TABLE IF NOT EXISTS public.ninja_api_audit (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  api_key_id uuid,
  request_id text NOT NULL,
  method text NOT NULL,
  resource text NOT NULL,
  response_status integer NOT NULL,
  occurred_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS api_key_id uuid;
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS request_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS method text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS resource text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS response_status integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.ninja_api_audit ADD COLUMN IF NOT EXISTS occurred_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_audit TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ninja_api_audit TO authenticated;
GRANT ALL ON TABLE public.ninja_api_audit TO service_role;

-- [Nível 4] public.offer_ideas (23 colunas | linhas na origem: 6)
CREATE TABLE IF NOT EXISTS public.offer_ideas (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  batch_id uuid,
  date_key text NOT NULL,
  date_label text NOT NULL,
  title text NOT NULL,
  audience text NOT NULL,
  audience_type text NOT NULL,
  promise text NOT NULL,
  delivery_format text NOT NULL,
  price_min_cents integer NOT NULL,
  price_max_cents integer NOT NULL,
  why_now text NOT NULL,
  saturation text NOT NULL,
  tags text[] DEFAULT '{}'::text[] NOT NULL,
  seal text NOT NULL,
  status text DEFAULT 'nova'::text NOT NULL,
  discard_reason text,
  quality smallint,
  quality_reasons text[] DEFAULT '{}'::text[] NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS batch_id uuid;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS date_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS date_label text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS audience text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS audience_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS promise text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS delivery_format text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS price_min_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS price_max_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS why_now text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS saturation text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS seal text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS status text DEFAULT 'nova'::text NOT NULL;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS discard_reason text;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS quality smallint;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS quality_reasons text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.offer_ideas ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_ideas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_ideas TO authenticated;
GRANT ALL ON TABLE public.offer_ideas TO service_role;

-- [Nível 4] public.offers (13 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.offers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  product_id uuid NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  status text DEFAULT 'draft'::text NOT NULL,
  price_cents integer NOT NULL,
  currency text NOT NULL,
  checkout_path text,
  payment_provider text,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS product_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS slug text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS price_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS checkout_path text;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS payment_provider text;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offers TO authenticated;
GRANT ALL ON TABLE public.offers TO service_role;

-- [Nível 4] public.physical_skus (11 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.physical_skus (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  product_id uuid NOT NULL,
  sku text NOT NULL,
  price_cents integer NOT NULL,
  currency text NOT NULL,
  weight_grams integer,
  stock_on_hand integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS product_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS sku text; -- NOT NULL na origem (sem default)
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS price_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS weight_grams integer;
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS stock_on_hand integer DEFAULT 0 NOT NULL;
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS status text DEFAULT 'active'::text NOT NULL;
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.physical_skus ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.physical_skus TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.physical_skus TO authenticated;
GRANT ALL ON TABLE public.physical_skus TO service_role;

-- [Nível 4] public.product_viability_assessments (18 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_viability_assessments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  product_id uuid,
  name text NOT NULL,
  mode text DEFAULT 'own'::text NOT NULL,
  inputs jsonb DEFAULT '{}'::jsonb NOT NULL,
  test_results jsonb DEFAULT '{}'::jsonb NOT NULL,
  checklist jsonb DEFAULT '{}'::jsonb NOT NULL,
  manual_stage text,
  validation_criterion text,
  validation_period text,
  gate_decision text DEFAULT 'dados_insuficientes'::text NOT NULL,
  validation_status text DEFAULT 'nao_avaliado'::text NOT NULL,
  next_action text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS mode text DEFAULT 'own'::text NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS inputs jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS test_results jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS checklist jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS manual_stage text;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS validation_criterion text;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS validation_period text;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS gate_decision text DEFAULT 'dados_insuficientes'::text NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS validation_status text DEFAULT 'nao_avaliado'::text NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS next_action text;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_viability_assessments ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_viability_assessments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_viability_assessments TO authenticated;
GRANT ALL ON TABLE public.product_viability_assessments TO service_role;

-- [Nível 4] public.production_briefs (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.production_briefs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  product_id uuid,
  title text NOT NULL,
  fields jsonb DEFAULT '{}'::jsonb NOT NULL,
  status text DEFAULT 'rascunho'::text NOT NULL,
  version integer DEFAULT 1 NOT NULL,
  approved_at timestamp with time zone,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS fields jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS status text DEFAULT 'rascunho'::text NOT NULL;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS version integer DEFAULT 1 NOT NULL;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS approved_at timestamp with time zone;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.production_briefs ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.production_briefs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.production_briefs TO authenticated;
GRANT ALL ON TABLE public.production_briefs TO service_role;

-- [Nível 4] public.seo_pages (21 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.seo_pages (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  site_url text NOT NULL,
  slug text NOT NULL,
  product_id uuid,
  product_name text NOT NULL,
  description text NOT NULL,
  title text,
  meta_description text,
  locale text DEFAULT 'pt-BR'::text NOT NULL,
  image_url text,
  price_cents integer,
  currency text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  sales_document jsonb,
  sales_version integer DEFAULT 0 NOT NULL,
  publication_status text DEFAULT 'draft'::text NOT NULL,
  public_slug text
);
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS site_url text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS slug text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS product_name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS description text; -- NOT NULL na origem (sem default)
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS meta_description text;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS locale text DEFAULT 'pt-BR'::text NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS price_cents integer;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS sales_document jsonb;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS sales_version integer DEFAULT 0 NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS publication_status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.seo_pages ADD COLUMN IF NOT EXISTS public_slug text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seo_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.seo_pages TO authenticated;
GRANT ALL ON TABLE public.seo_pages TO service_role;

-- [Nível 4] public.site_search_snapshots (11 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.site_search_snapshots (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  site_id uuid NOT NULL,
  project_id uuid NOT NULL,
  property text,
  status text NOT NULL,
  candidates text[] DEFAULT '{}'::text[] NOT NULL,
  period_start date,
  period_end date,
  data jsonb,
  message text,
  refreshed_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS site_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS property text;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS status text; -- NOT NULL na origem (sem default)
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS candidates text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS period_start date;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS period_end date;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS data jsonb;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.site_search_snapshots ADD COLUMN IF NOT EXISTS refreshed_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_search_snapshots TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_search_snapshots TO authenticated;
GRANT ALL ON TABLE public.site_search_snapshots TO service_role;

-- [Nível 4] public.trust_seals (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.trust_seals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  policy_id uuid NOT NULL,
  product_id uuid,
  label text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS policy_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS label text; -- NOT NULL na origem (sem default)
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS status text DEFAULT 'active'::text NOT NULL;
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.trust_seals ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.trust_seals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.trust_seals TO authenticated;
GRANT ALL ON TABLE public.trust_seals TO service_role;

-- [Nível 5] public.checkout_offer_steps (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.checkout_offer_steps (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  offer_id uuid NOT NULL,
  step_type text NOT NULL,
  step_order integer DEFAULT 1 NOT NULL,
  target_offer_id uuid NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS step_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS step_order integer DEFAULT 1 NOT NULL;
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS target_offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL;
ALTER TABLE public.checkout_offer_steps ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.checkout_offer_steps TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.checkout_offer_steps TO authenticated;
GRANT ALL ON TABLE public.checkout_offer_steps TO service_role;

-- [Nível 5] public.creator_scene_jobs (13 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.creator_scene_jobs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  gateway_job_id text NOT NULL,
  prompt text NOT NULL,
  aspect text NOT NULL,
  seconds integer NOT NULL,
  status text DEFAULT 'queued'::text NOT NULL,
  progress integer DEFAULT 0 NOT NULL,
  asset_id uuid,
  error_message text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid() NOT NULL;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS gateway_job_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS prompt text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS aspect text; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS seconds integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS status text DEFAULT 'queued'::text NOT NULL;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0 NOT NULL;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS asset_id uuid;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS error_message text;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.creator_scene_jobs ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_scene_jobs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.creator_scene_jobs TO authenticated;
GRANT ALL ON TABLE public.creator_scene_jobs TO service_role;

-- [Nível 5] public.customer_subscriptions (18 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.customer_subscriptions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  offer_id uuid,
  provider text NOT NULL,
  provider_subscription_id text,
  status text DEFAULT 'pending'::text NOT NULL,
  currency text NOT NULL,
  amount_cents integer NOT NULL,
  interval text NOT NULL,
  interval_count integer DEFAULT 1 NOT NULL,
  current_period_start timestamp with time zone,
  current_period_end timestamp with time zone,
  cancel_at_period_end boolean DEFAULT false NOT NULL,
  cancelled_at timestamp with time zone,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS customer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS offer_id uuid;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS provider text; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS provider_subscription_id text;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'::text NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS amount_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS interval text; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS interval_count integer DEFAULT 1 NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS current_period_start timestamp with time zone;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS current_period_end timestamp with time zone;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean DEFAULT false NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS cancelled_at timestamp with time zone;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.customer_subscriptions ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.customer_subscriptions TO anon;
GRANT SELECT ON TABLE public.customer_subscriptions TO authenticated;
GRANT ALL ON TABLE public.customer_subscriptions TO service_role;

-- [Nível 5] public.distribution_posts (17 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.distribution_posts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  channel text NOT NULL,
  channel_kind text DEFAULT 'own'::text NOT NULL,
  body text NOT NULL,
  link_url text,
  final_url text,
  utm_campaign text,
  creator_asset_id uuid,
  scheduled_for timestamp with time zone,
  status text DEFAULT 'draft'::text NOT NULL,
  published_at timestamp with time zone,
  published_url text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  organic_group_id uuid
);
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS channel text; -- NOT NULL na origem (sem default)
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS channel_kind text DEFAULT 'own'::text NOT NULL;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS body text; -- NOT NULL na origem (sem default)
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS link_url text;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS final_url text;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS utm_campaign text;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS creator_asset_id uuid;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS scheduled_for timestamp with time zone;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS published_at timestamp with time zone;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS published_url text;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.distribution_posts ADD COLUMN IF NOT EXISTS organic_group_id uuid;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.distribution_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.distribution_posts TO authenticated;
GRANT ALL ON TABLE public.distribution_posts TO service_role;

-- [Nível 5] public.experiment_results (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.experiment_results (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  experiment_id uuid NOT NULL,
  project_id uuid NOT NULL,
  variant text NOT NULL,
  sample_size integer NOT NULL,
  conversions integer NOT NULL,
  note text,
  created_by uuid,
  recorded_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS experiment_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS variant text; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS sample_size integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS conversions integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.experiment_results ADD COLUMN IF NOT EXISTS recorded_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.experiment_results TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.experiment_results TO authenticated;
GRANT ALL ON TABLE public.experiment_results TO service_role;

-- [Nível 5] public.factory_image_runs (13 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.factory_image_runs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  brief_id uuid,
  asset_id uuid,
  parent_id uuid,
  mode text NOT NULL,
  purpose text DEFAULT 'livre'::text NOT NULL,
  aspect text NOT NULL,
  prompt text NOT NULL,
  model text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS brief_id uuid;
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS asset_id uuid;
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS parent_id uuid;
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS mode text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS purpose text DEFAULT 'livre'::text NOT NULL;
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS aspect text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS prompt text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS model text; -- NOT NULL na origem (sem default)
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.factory_image_runs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.factory_image_runs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.factory_image_runs TO authenticated;
GRANT ALL ON TABLE public.factory_image_runs TO service_role;

-- [Nível 5] public.geo_demand_index (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.geo_demand_index (
  country_code character(2) NOT NULL,
  offer_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  project_id uuid NOT NULL,
  intensity numeric(5,2) NOT NULL,
  sources_used text[] DEFAULT '{}'::text[] NOT NULL,
  signal_count integer DEFAULT 0 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS country_code character(2); -- NOT NULL na origem (sem default)
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS intensity numeric(5,2); -- NOT NULL na origem (sem default)
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS sources_used text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS signal_count integer DEFAULT 0 NOT NULL;
ALTER TABLE public.geo_demand_index ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.geo_demand_index TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.geo_demand_index TO authenticated;
GRANT ALL ON TABLE public.geo_demand_index TO service_role;

-- [Nível 5] public.idea_feedback (8 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.idea_feedback (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  idea_id uuid NOT NULL,
  user_id uuid DEFAULT auth.uid() NOT NULL,
  kind text NOT NULL,
  reason text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS idea_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() NOT NULL;
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS reason text;
ALTER TABLE public.idea_feedback ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.idea_feedback TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.idea_feedback TO authenticated;
GRANT ALL ON TABLE public.idea_feedback TO service_role;

-- [Nível 5] public.market_radar_observations (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.market_radar_observations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  offer_id uuid NOT NULL,
  source text NOT NULL,
  source_url text,
  observed_at timestamp with time zone DEFAULT now() NOT NULL,
  ad_delivery_start_at timestamp with time zone,
  ad_age_days numeric(10,2),
  demand_value numeric(18,4),
  demand_unit text,
  demand_direction numeric(12,6),
  evidence_status text NOT NULL,
  raw_evidence jsonb DEFAULT '{}'::jsonb NOT NULL
);
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS observed_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS ad_delivery_start_at timestamp with time zone;
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS ad_age_days numeric(10,2);
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS demand_value numeric(18,4);
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS demand_unit text;
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS demand_direction numeric(12,6);
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS evidence_status text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_radar_observations ADD COLUMN IF NOT EXISTS raw_evidence jsonb DEFAULT '{}'::jsonb NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_radar_observations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_radar_observations TO authenticated;
GRANT ALL ON TABLE public.market_radar_observations TO service_role;

-- [Nível 5] public.market_signals (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.market_signals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  organization_id uuid NOT NULL,
  project_id uuid NOT NULL,
  offer_id uuid NOT NULL,
  source text NOT NULL,
  criterion text NOT NULL,
  raw_value numeric,
  raw_unit text,
  normalized_value numeric(5,2) NOT NULL,
  normalization_method text NOT NULL,
  country_code character(2),
  source_ref text NOT NULL,
  source_url text,
  collected_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS source text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS criterion text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS raw_value numeric;
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS raw_unit text;
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS normalized_value numeric(5,2); -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS normalization_method text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS country_code character(2);
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS source_ref text; -- NOT NULL na origem (sem default)
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS collected_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.market_signals ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_signals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_signals TO authenticated;
GRANT ALL ON TABLE public.market_signals TO service_role;

-- [Nível 5] public.offer_plans (13 colunas | linhas na origem: 2)
CREATE TABLE IF NOT EXISTS public.offer_plans (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  idea_id uuid,
  name text NOT NULL,
  status text DEFAULT 'rascunho'::text NOT NULL,
  blocks jsonb DEFAULT '{}'::jsonb NOT NULL,
  calc jsonb DEFAULT '{}'::jsonb NOT NULL,
  provider text,
  version integer DEFAULT 1 NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS idea_id uuid;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS status text DEFAULT 'rascunho'::text NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS blocks jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS calc jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS version integer DEFAULT 1 NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.offer_plans ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_plans TO authenticated;
GRANT ALL ON TABLE public.offer_plans TO service_role;

-- [Nível 5] public.opportunity_scores (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.opportunity_scores (
  offer_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  project_id uuid NOT NULL,
  opportunity_score numeric(5,2) NOT NULL,
  sources_used text[] NOT NULL,
  criteria_used text[] NOT NULL,
  missing_criteria text[] DEFAULT '{}'::text[] NOT NULL,
  weights_applied jsonb DEFAULT '{}'::jsonb NOT NULL,
  trend text NOT NULL,
  trend_basis text NOT NULL,
  seasonal_matches jsonb DEFAULT '[]'::jsonb NOT NULL,
  calculated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS organization_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS opportunity_score numeric(5,2); -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS sources_used text[]; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS criteria_used text[]; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS missing_criteria text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS weights_applied jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS trend text; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS trend_basis text; -- NOT NULL na origem (sem default)
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS seasonal_matches jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE public.opportunity_scores ADD COLUMN IF NOT EXISTS calculated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.opportunity_scores TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.opportunity_scores TO authenticated;
GRANT ALL ON TABLE public.opportunity_scores TO service_role;

-- [Nível 5] public.orders (36 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  product_id uuid,
  customer_id uuid,
  campaign_id uuid,
  status text DEFAULT 'paid'::text NOT NULL,
  amount_cents integer DEFAULT 0 NOT NULL,
  fee_cents integer DEFAULT 0 NOT NULL,
  currency text DEFAULT 'BRL'::text NOT NULL,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  payment_provider text,
  provider_payment_id text,
  offer_id uuid,
  payment_method text,
  billing_interval text,
  affiliate_id uuid,
  parent_order_id uuid,
  paid_at timestamp with time zone,
  checkout_completed_at timestamp with time zone,
  visitor_id text,
  session_id text,
  click_id text,
  conversion_id text,
  payment_status text DEFAULT 'pending'::text NOT NULL,
  payment_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  checkout_idempotency_key text,
  sku_id uuid,
  quantity integer DEFAULT 1 NOT NULL,
  buyer_currency text,
  fulfillment_status text DEFAULT 'not_applicable'::text NOT NULL
);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS campaign_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status text DEFAULT 'paid'::text NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS amount_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS fee_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS currency text DEFAULT 'BRL'::text NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS utm_source text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS utm_medium text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS utm_campaign text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS utm_term text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS utm_content text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS data_kind data_kind DEFAULT 'OBSERVED'::data_kind NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_provider text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS provider_payment_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS offer_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS billing_interval text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS affiliate_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS parent_order_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at timestamp with time zone;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS checkout_completed_at timestamp with time zone;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS click_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS conversion_id text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending'::text NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_metadata jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS checkout_idempotency_key text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sku_id uuid;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quantity integer DEFAULT 1 NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS buyer_currency text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS fulfillment_status text DEFAULT 'not_applicable'::text NOT NULL;
GRANT SELECT ON TABLE public.orders TO anon;
GRANT SELECT ON TABLE public.orders TO authenticated;
GRANT ALL ON TABLE public.orders TO service_role;

-- [Nível 5] public.product_candidates (26 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_candidates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  title text NOT NULL,
  category text,
  niche text,
  description text,
  audience text,
  country text,
  language text,
  product_kind text DEFAULT 'digital'::text NOT NULL,
  format text DEFAULT 'outro'::text NOT NULL,
  source_id text NOT NULL,
  source_url text,
  collected_at timestamp with time zone DEFAULT now() NOT NULL,
  observed_price_cents integer,
  currency text,
  distribution_model text,
  confidence text DEFAULT 'observado'::text NOT NULL,
  status text DEFAULT 'encontrado'::text NOT NULL,
  dedupe_key text NOT NULL,
  research_job_id uuid,
  radar_offer_id uuid,
  notes text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS niche text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS audience text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS language text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS product_kind text DEFAULT 'digital'::text NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS format text DEFAULT 'outro'::text NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS source_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS collected_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS observed_price_cents integer;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS distribution_model text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS confidence text DEFAULT 'observado'::text NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS status text DEFAULT 'encontrado'::text NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS dedupe_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS research_job_id uuid;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS radar_offer_id uuid;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_candidates ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_candidates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_candidates TO authenticated;
GRANT ALL ON TABLE public.product_candidates TO service_role;

-- [Nível 5] public.product_viability_history (7 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_viability_history (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  assessment_id uuid NOT NULL,
  project_id uuid NOT NULL,
  gate_decision text NOT NULL,
  validation_status text NOT NULL,
  changed_by uuid,
  changed_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS assessment_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS gate_decision text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS validation_status text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS changed_by uuid;
ALTER TABLE public.product_viability_history ADD COLUMN IF NOT EXISTS changed_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_viability_history TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_viability_history TO authenticated;
GRANT ALL ON TABLE public.product_viability_history TO service_role;

-- [Nível 5] public.radar_test_plans (25 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.radar_test_plans (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  offer_id uuid NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  max_cost_cents integer NOT NULL,
  currency text NOT NULL,
  risk_ceiling_cents integer NOT NULL,
  duration_days integer NOT NULL,
  hypothesis text NOT NULL,
  stop_rule text NOT NULL,
  status text DEFAULT 'rascunho'::text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  evidence_level smallint,
  target_metric text,
  cooling_started_at timestamp with time zone,
  started_at timestamp with time zone,
  ended_at timestamp with time zone,
  result text,
  learning text,
  outcome text,
  spent_cents integer,
  revenue_cents integer,
  escalation_justification text
);
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS max_cost_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS currency text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS risk_ceiling_cents integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS duration_days integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS hypothesis text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS stop_rule text; -- NOT NULL na origem (sem default)
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS status text DEFAULT 'rascunho'::text NOT NULL;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS evidence_level smallint;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS target_metric text;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS cooling_started_at timestamp with time zone;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS started_at timestamp with time zone;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS ended_at timestamp with time zone;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS result text;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS learning text;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS outcome text;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS spent_cents integer;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS revenue_cents integer;
ALTER TABLE public.radar_test_plans ADD COLUMN IF NOT EXISTS escalation_justification text;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_test_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.radar_test_plans TO authenticated;
GRANT ALL ON TABLE public.radar_test_plans TO service_role;

-- [Nível 5] public.sales_page_events (6 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.sales_page_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  page_id uuid NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  kind text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS page_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_events ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_events TO authenticated;
GRANT ALL ON TABLE public.sales_page_events TO service_role;

-- [Nível 5] public.sales_page_operations (11 colunas | linhas na origem: 5)
CREATE TABLE IF NOT EXISTS public.sales_page_operations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  user_id uuid NOT NULL,
  message_id text NOT NULL,
  page_id uuid,
  intent text NOT NULL,
  status text DEFAULT 'running'::text NOT NULL,
  provider text,
  result jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS user_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS message_id text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS page_id uuid;
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS intent text; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS status text DEFAULT 'running'::text NOT NULL;
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS result jsonb;
ALTER TABLE public.sales_page_operations ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_operations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_operations TO authenticated;
GRANT ALL ON TABLE public.sales_page_operations TO service_role;

-- [Nível 5] public.sales_page_versions (7 colunas | linhas na origem: 3)
CREATE TABLE IF NOT EXISTS public.sales_page_versions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  page_id uuid NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  version integer NOT NULL,
  document jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS page_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS version integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS document jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.sales_page_versions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_versions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sales_page_versions TO authenticated;
GRANT ALL ON TABLE public.sales_page_versions TO service_role;

-- [Nível 6] public.abandoned_carts (16 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.abandoned_carts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  offer_id uuid,
  customer_id uuid,
  visitor_id text,
  session_id text,
  email text,
  currency text,
  amount_cents integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  recovery_attempts integer DEFAULT 0 NOT NULL,
  last_recovery_at timestamp with time zone,
  recovered_order_id uuid,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS offer_id uuid;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS customer_id uuid;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS amount_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS status text DEFAULT 'open'::text NOT NULL;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS recovery_attempts integer DEFAULT 0 NOT NULL;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS last_recovery_at timestamp with time zone;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS recovered_order_id uuid;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.abandoned_carts ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.abandoned_carts TO anon;
GRANT SELECT ON TABLE public.abandoned_carts TO authenticated;
GRANT ALL ON TABLE public.abandoned_carts TO service_role;

-- [Nível 6] public.ad_test_creatives (14 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.ad_test_creatives (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  hook text NOT NULL,
  format text NOT NULL,
  goal text DEFAULT 'venda'::text NOT NULL,
  angle jsonb NOT NULL,
  headline text NOT NULL,
  copies jsonb NOT NULL,
  results jsonb,
  results_source text,
  results_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS plan_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS hook text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS format text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS goal text DEFAULT 'venda'::text NOT NULL;
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS angle jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS headline text; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS copies jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS results jsonb;
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS results_source text;
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS results_at timestamp with time zone;
ALTER TABLE public.ad_test_creatives ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_test_creatives TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ad_test_creatives TO authenticated;
GRANT ALL ON TABLE public.ad_test_creatives TO service_role;

-- [Nível 6] public.affiliate_conversions (13 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  affiliate_id uuid NOT NULL,
  order_id uuid NOT NULL,
  commission_cents integer DEFAULT 0 NOT NULL,
  currency text,
  status text DEFAULT 'pending'::text NOT NULL,
  eligible_at timestamp with time zone,
  approved_at timestamp with time zone,
  paid_at timestamp with time zone,
  payout_reference text,
  reversed_reason text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS affiliate_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS order_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS commission_cents integer DEFAULT 0 NOT NULL;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'::text NOT NULL;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS eligible_at timestamp with time zone;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS approved_at timestamp with time zone;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS paid_at timestamp with time zone;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS payout_reference text;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS reversed_reason text;
ALTER TABLE public.affiliate_conversions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.affiliate_conversions TO anon;
GRANT SELECT ON TABLE public.affiliate_conversions TO authenticated;
GRANT ALL ON TABLE public.affiliate_conversions TO service_role;

-- [Nível 6] public.automation_runs (15 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.automation_runs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  rule_id uuid,
  rule_name text NOT NULL,
  trigger_type text NOT NULL,
  action_type text NOT NULL,
  action_value text NOT NULL,
  customer_id uuid,
  order_id uuid,
  status text NOT NULL,
  detail text,
  dedupe_key text NOT NULL,
  decided_by uuid,
  decided_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS rule_id uuid;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS rule_name text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS trigger_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS action_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS action_value text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS customer_id uuid;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS order_id uuid;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS status text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS detail text;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS dedupe_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS decided_by uuid;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS decided_at timestamp with time zone;
ALTER TABLE public.automation_runs ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.automation_runs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.automation_runs TO authenticated;
GRANT ALL ON TABLE public.automation_runs TO service_role;

-- [Nível 6] public.checkout_sessions (14 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.checkout_sessions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  offer_id uuid NOT NULL,
  order_id uuid,
  visitor_id text,
  session_id text,
  affiliate_code text,
  country_code text,
  currency text,
  payment_method text,
  status text DEFAULT 'started'::text NOT NULL,
  idempotency_key text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS offer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS order_id uuid;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS affiliate_code text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS country_code text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS currency text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS payment_method text;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS status text DEFAULT 'started'::text NOT NULL;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS idempotency_key text; -- NOT NULL na origem (sem default)
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.checkout_sessions ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.checkout_sessions TO anon;
GRANT SELECT ON TABLE public.checkout_sessions TO authenticated;
GRANT ALL ON TABLE public.checkout_sessions TO service_role;

-- [Nível 6] public.customer_memberships (12 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.customer_memberships (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  product_id uuid,
  order_id uuid,
  subscription_id uuid,
  status text DEFAULT 'active'::text NOT NULL,
  access_starts_at timestamp with time zone DEFAULT now() NOT NULL,
  access_ends_at timestamp with time zone,
  revoked_reason text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS customer_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS product_id uuid;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS order_id uuid;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS subscription_id uuid;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS status text DEFAULT 'active'::text NOT NULL;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS access_starts_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS access_ends_at timestamp with time zone;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS revoked_reason text;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.customer_memberships ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.customer_memberships TO anon;
GRANT SELECT ON TABLE public.customer_memberships TO authenticated;
GRANT ALL ON TABLE public.customer_memberships TO service_role;

-- [Nível 6] public.deliverable_kits (8 colunas | linhas na origem: 1)
CREATE TABLE IF NOT EXISTS public.deliverable_kits (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  document jsonb NOT NULL,
  version integer DEFAULT 1 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS plan_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS document jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS version integer DEFAULT 1 NOT NULL;
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.deliverable_kits ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.deliverable_kits TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.deliverable_kits TO authenticated;
GRANT ALL ON TABLE public.deliverable_kits TO service_role;

-- [Nível 6] public.offer_plan_versions (10 colunas | linhas na origem: 3)
CREATE TABLE IF NOT EXISTS public.offer_plan_versions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  version integer NOT NULL,
  snapshot jsonb NOT NULL,
  author text NOT NULL,
  note text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS workspace_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS plan_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS version integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS snapshot jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS author text; -- NOT NULL na origem (sem default)
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE public.offer_plan_versions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_plan_versions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offer_plan_versions TO authenticated;
GRANT ALL ON TABLE public.offer_plan_versions TO service_role;

-- [Nível 6] public.product_analyses (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_analyses (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  candidate_id uuid NOT NULL,
  verdict text NOT NULL,
  inputs jsonb NOT NULL,
  result jsonb NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS candidate_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS verdict text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS inputs jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS result jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_analyses ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_analyses TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_analyses TO authenticated;
GRANT ALL ON TABLE public.product_analyses TO service_role;

-- [Nível 6] public.product_builds (30 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_builds (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  candidate_id uuid,
  title text NOT NULL,
  product_type text NOT NULL,
  audience text,
  goal text,
  depth text DEFAULT 'completo'::text NOT NULL,
  language text DEFAULT 'pt-BR'::text NOT NULL,
  rights_basis text DEFAULT 'own_content'::text NOT NULL,
  own_content_confirmed boolean DEFAULT false NOT NULL,
  theme jsonb DEFAULT '{}'::jsonb NOT NULL,
  doc jsonb DEFAULT '{}'::jsonb NOT NULL,
  manual_checks jsonb DEFAULT '{}'::jsonb NOT NULL,
  quality jsonb,
  quality_checked_at timestamp with time zone,
  status text DEFAULT 'em_preparacao'::text NOT NULL,
  planned_price_cents integer,
  unit_cost_cents integer,
  payment_fee_pct numeric(5,2),
  tax_pct numeric(5,2),
  currency text DEFAULT 'BRL'::text NOT NULL,
  sales_product_id uuid,
  approval_checks jsonb,
  approved_by uuid,
  approved_at timestamp with time zone,
  published_at timestamp with time zone,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS candidate_id uuid;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS title text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS product_type text; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS audience text;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS goal text;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS depth text DEFAULT 'completo'::text NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS language text DEFAULT 'pt-BR'::text NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS rights_basis text DEFAULT 'own_content'::text NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS own_content_confirmed boolean DEFAULT false NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS theme jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS doc jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS manual_checks jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS quality jsonb;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS quality_checked_at timestamp with time zone;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS status text DEFAULT 'em_preparacao'::text NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS planned_price_cents integer;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS unit_cost_cents integer;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS payment_fee_pct numeric(5,2);
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS tax_pct numeric(5,2);
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS currency text DEFAULT 'BRL'::text NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS sales_product_id uuid;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS approval_checks jsonb;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS approved_by uuid;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS approved_at timestamp with time zone;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS published_at timestamp with time zone;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_builds ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_builds TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_builds TO authenticated;
GRANT ALL ON TABLE public.product_builds TO service_role;

-- [Nível 6] public.product_rights_evidence (18 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_rights_evidence (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  candidate_id uuid NOT NULL,
  rights_class text DEFAULT 'unknown'::text NOT NULL,
  holder text,
  origin text,
  url text,
  license_doc_url text,
  can_modify boolean DEFAULT false NOT NULL,
  can_distribute boolean DEFAULT false NOT NULL,
  can_resell boolean DEFAULT false NOT NULL,
  restrictions text,
  valid_until date,
  verified_at timestamp with time zone,
  confirmed boolean DEFAULT false NOT NULL,
  approved_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS candidate_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS rights_class text DEFAULT 'unknown'::text NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS holder text;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS origin text;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS url text;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS license_doc_url text;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS can_modify boolean DEFAULT false NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS can_distribute boolean DEFAULT false NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS can_resell boolean DEFAULT false NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS restrictions text;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS valid_until date;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS verified_at timestamp with time zone;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS confirmed boolean DEFAULT false NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS approved_by uuid;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_rights_evidence ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_rights_evidence TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_rights_evidence TO authenticated;
GRANT ALL ON TABLE public.product_rights_evidence TO service_role;

-- [Nível 6] public.stock_movements (9 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  sku_id uuid NOT NULL,
  order_id uuid,
  kind text NOT NULL,
  delta integer NOT NULL,
  reason text,
  actor_user_id uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS sku_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS order_id uuid;
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS kind text; -- NOT NULL na origem (sem default)
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS delta integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS reason text;
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS actor_user_id uuid;
ALTER TABLE public.stock_movements ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT ON TABLE public.stock_movements TO anon;
GRANT SELECT ON TABLE public.stock_movements TO authenticated;
GRANT ALL ON TABLE public.stock_movements TO service_role;

-- [Nível 7] public.product_build_versions (11 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_build_versions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  build_id uuid NOT NULL,
  version integer NOT NULL,
  doc jsonb NOT NULL,
  note text,
  file_path text,
  file_bytes integer,
  page_count integer,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS build_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS version integer; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS doc jsonb; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS file_path text;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS file_bytes integer;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS page_count integer;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_build_versions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_build_versions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_build_versions TO authenticated;
GRANT ALL ON TABLE public.product_build_versions TO service_role;

-- [Nível 7] public.product_launches (8 colunas | linhas na origem: 0)
CREATE TABLE IF NOT EXISTS public.product_launches (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  build_id uuid NOT NULL,
  offer jsonb DEFAULT '{}'::jsonb NOT NULL,
  campaign_draft_id uuid,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL;
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS project_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS build_id uuid; -- NOT NULL na origem (sem default)
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS offer jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS campaign_draft_id uuid;
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE public.product_launches ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_launches TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_launches TO authenticated;
GRANT ALL ON TABLE public.product_launches TO service_role;


-- =============================================================================
-- VIEW pública da origem (1 view, 15 colunas | security_invoker = true)
-- Nota: 131 tabelas base (1.551 colunas) + 1 view (15 colunas) = 1.566 colunas em information_schema.columns.
-- =============================================================================
CREATE OR REPLACE VIEW public.radar_globe_points
WITH (security_invoker = true) AS
 SELECT s.country_code AS iso2,
    c.name_pt,
    c.lat,
    c.lng,
    s.signal_type AS layer,
    count(*)::integer AS signals,
    max(s.collected_at) AS last_collected_at,
    array_agg(DISTINCT src.slug) AS sources,
    max(src.cadence_minutes) AS cadence_minutes,
    count(*) FILTER (WHERE s.trend = 'alta'::text)::integer AS trend_up,
    count(*) FILTER (WHERE s.trend = 'estavel'::text)::integer AS trend_stable,
    count(*) FILTER (WHERE s.trend = 'baixa'::text)::integer AS trend_down,
    NULL::date AS next_date,
    NULL::numeric AS value_num,
    NULL::text AS value_window
   FROM public.radar_signals s
     JOIN public.radar_countries c ON c.iso2 = s.country_code
     JOIN public.radar_sources src ON src.id = s.source_id
  WHERE s.signal_type <> 'contexto'::text
  GROUP BY s.country_code, c.name_pt, c.lat, c.lng, s.signal_type
UNION ALL
 SELECT d.country_code AS iso2,
    c.name_pt,
    c.lat,
    c.lng,
    'data'::text AS layer,
    count(*)::integer AS signals,
    max(d.collected_at) AS last_collected_at,
    array_agg(DISTINCT src.slug) AS sources,
    max(src.cadence_minutes) AS cadence_minutes,
    0 AS trend_up,
    0 AS trend_stable,
    0 AS trend_down,
    min(d.date) AS next_date,
    NULL::numeric AS value_num,
    NULL::text AS value_window
   FROM public.radar_dates d
     JOIN public.radar_countries c ON c.iso2 = d.country_code
     JOIN public.radar_sources src ON src.id = d.source_id
  WHERE d.date >= (now() AT TIME ZONE 'utc'::text)::date AND d.date <= ((now() AT TIME ZONE 'utc'::text)::date + 60)
  GROUP BY d.country_code, c.name_pt, c.lat, c.lng
UNION ALL
 SELECT ctx.country_code AS iso2,
    ctx.name_pt,
    ctx.lat,
    ctx.lng,
    ctx."case" AS layer,
    ctx."?column?" AS signals,
    ctx.collected_at AS last_collected_at,
    ctx."array" AS sources,
    ctx.cadence_minutes,
    ctx."?column?_1" AS trend_up,
    ctx."?column?_2" AS trend_stable,
    ctx."?column?_3" AS trend_down,
    ctx.date AS next_date,
    ctx.value AS value_num,
    ctx.window_label AS value_window
   FROM ( SELECT DISTINCT ON (s.country_code, s.category) s.country_code,
            c.name_pt,
            c.lat,
            c.lng,
                CASE s.category
                    WHEN 'NY.GDP.PCAP.CD'::text THEN 'renda'::text
                    ELSE 'internet'::text
                END AS "case",
            1 AS "?column?",
            s.collected_at,
            ARRAY[src.slug] AS "array",
            src.cadence_minutes,
            0 AS "?column?",
            0 AS "?column?",
            0 AS "?column?",
            NULL::date AS date,
            s.value,
            s.window_label
           FROM public.radar_signals s
             JOIN public.radar_countries c ON c.iso2 = s.country_code
             JOIN public.radar_sources src ON src.id = s.source_id
          WHERE s.signal_type = 'contexto'::text AND (s.category = ANY (ARRAY['NY.GDP.PCAP.CD'::text, 'IT.NET.USER.ZS'::text])) AND s.value IS NOT NULL
          ORDER BY s.country_code, s.category, s.window_label DESC, s.collected_at DESC) ctx(country_code, name_pt, lat, lng, "case", "?column?", collected_at, "array", cadence_minutes, "?column?_1", "?column?_2", "?column?_3", date, value, window_label);

GRANT SELECT ON public.radar_globe_points TO authenticated, service_role;
