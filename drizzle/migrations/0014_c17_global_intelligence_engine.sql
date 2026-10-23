-- C17 — NINJA Global Intelligence Engine
-- Pipeline tables: raw normalized signals -> configurable weights -> precomputed scores -> geo demand index.

CREATE TABLE public.market_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL REFERENCES public.market_radar_offers(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('meta_ad_library','search_console','keyword_planner','youtube','reddit','google_trends')),
  criterion text NOT NULL CHECK (criterion IN ('volume_busca','concorrencia_anuncio','engajamento_social','tendencia_crescimento','dor_real_publico')),
  raw_value numeric,
  raw_unit text,
  normalized_value numeric(5,2) NOT NULL CHECK (normalized_value BETWEEN 0 AND 100),
  normalization_method text NOT NULL,
  country_code char(2),
  source_ref text NOT NULL,
  source_url text,
  collected_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (offer_id, source, criterion, source_ref)
);
GRANT SELECT ON public.market_signals TO authenticated;
GRANT ALL ON public.market_signals TO service_role;
ALTER TABLE public.market_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY market_signals_member_read ON public.market_signals FOR SELECT TO authenticated USING (public.is_org_member(organization_id));
CREATE INDEX idx_market_signals_offer ON public.market_signals(offer_id, criterion, collected_at DESC);
CREATE INDEX idx_market_signals_project ON public.market_signals(project_id, collected_at DESC);

CREATE TABLE public.opportunity_score_weights (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  criterion text NOT NULL CHECK (criterion IN ('volume_busca','concorrencia_anuncio','engajamento_social','tendencia_crescimento','dor_real_publico')),
  weight numeric(4,3) NOT NULL CHECK (weight > 0 AND weight <= 1),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, criterion)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunity_score_weights TO authenticated;
GRANT ALL ON public.opportunity_score_weights TO service_role;
ALTER TABLE public.opportunity_score_weights ENABLE ROW LEVEL SECURITY;
CREATE POLICY osw_member_read ON public.opportunity_score_weights FOR SELECT TO authenticated USING (public.is_org_member(organization_id));
CREATE POLICY osw_admin_insert ON public.opportunity_score_weights FOR INSERT TO authenticated WITH CHECK (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));
CREATE POLICY osw_admin_update ON public.opportunity_score_weights FOR UPDATE TO authenticated USING (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[])) WITH CHECK (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));
CREATE POLICY osw_admin_delete ON public.opportunity_score_weights FOR DELETE TO authenticated USING (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));

CREATE TABLE public.opportunity_scores (
  offer_id uuid PRIMARY KEY REFERENCES public.market_radar_offers(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  opportunity_score numeric(5,2) NOT NULL CHECK (opportunity_score BETWEEN 0 AND 100),
  sources_used text[] NOT NULL,
  criteria_used text[] NOT NULL,
  missing_criteria text[] NOT NULL DEFAULT '{}',
  weights_applied jsonb NOT NULL DEFAULT '{}'::jsonb,
  trend text NOT NULL CHECK (trend IN ('alta','estavel','baixa')),
  trend_basis text NOT NULL,
  seasonal_matches jsonb NOT NULL DEFAULT '[]'::jsonb,
  calculated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.opportunity_scores TO authenticated;
GRANT ALL ON public.opportunity_scores TO service_role;
ALTER TABLE public.opportunity_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY opportunity_scores_member_read ON public.opportunity_scores FOR SELECT TO authenticated USING (public.is_org_member(organization_id));
CREATE INDEX idx_opportunity_score ON public.opportunity_scores(opportunity_score DESC);
CREATE INDEX idx_opportunity_scores_project ON public.opportunity_scores(project_id, opportunity_score DESC);

CREATE TABLE public.geo_demand_index (
  country_code char(2) NOT NULL,
  offer_id uuid NOT NULL REFERENCES public.market_radar_offers(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  intensity numeric(5,2) NOT NULL CHECK (intensity BETWEEN 0 AND 100),
  sources_used text[] NOT NULL DEFAULT '{}',
  signal_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (country_code, offer_id)
);
GRANT SELECT ON public.geo_demand_index TO authenticated;
GRANT ALL ON public.geo_demand_index TO service_role;
ALTER TABLE public.geo_demand_index ENABLE ROW LEVEL SECURITY;
CREATE POLICY geo_demand_member_read ON public.geo_demand_index FOR SELECT TO authenticated USING (public.is_org_member(organization_id));
CREATE INDEX idx_geo_demand_pais ON public.geo_demand_index(country_code);
CREATE INDEX idx_geo_demand_project ON public.geo_demand_index(project_id, country_code);

CREATE TABLE public.intelligence_engine_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','error')),
  offers_scanned integer NOT NULL DEFAULT 0,
  signals_collected integer NOT NULL DEFAULT 0,
  scores_written integer NOT NULL DEFAULT 0,
  offers_without_signals integer NOT NULL DEFAULT 0,
  geo_rows_written integer NOT NULL DEFAULT 0,
  error_message text
);
GRANT ALL ON public.intelligence_engine_runs TO service_role;
ALTER TABLE public.intelligence_engine_runs ENABLE ROW LEVEL SECURITY;