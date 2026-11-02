-- Radar F4: offer category/origin, risk ceiling, test plans (drafts only), project dates; F5: realtime on collections.
ALTER TABLE public.market_radar_offers
  ADD COLUMN IF NOT EXISTS category text CHECK (category IS NULL OR char_length(btrim(category)) BETWEEN 1 AND 60),
  ADD COLUMN IF NOT EXISTS entry_mode text NOT NULL DEFAULT 'coletado' CHECK (entry_mode IN ('coletado','manual','importado')),
  ADD COLUMN IF NOT EXISTS saved_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;

-- Teto de Risco: the most the project accepts to lose in one test, per project.
CREATE TABLE public.radar_risk_ceilings (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  max_test_cost_cents integer NOT NULL CHECK (max_test_cost_cents BETWEEN 100 AND 100000000),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  updated_by uuid DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.radar_risk_ceilings_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.radar_risk_ceilings_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER radar_risk_ceilings_fill BEFORE INSERT OR UPDATE ON public.radar_risk_ceilings
FOR EACH ROW EXECUTE FUNCTION public.radar_risk_ceilings_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.radar_risk_ceilings TO authenticated;
GRANT ALL ON public.radar_risk_ceilings TO service_role;
ALTER TABLE public.radar_risk_ceilings ENABLE ROW LEVEL SECURITY;
CREATE POLICY risk_ceiling_read ON public.radar_risk_ceilings FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY risk_ceiling_insert ON public.radar_risk_ceilings FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY risk_ceiling_update ON public.radar_risk_ceilings FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY risk_ceiling_delete ON public.radar_risk_ceilings FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- Test plans are drafts: they never spend money; the max cost can never exceed the project's risk ceiling.
CREATE TABLE public.radar_test_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.market_radar_offers(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  max_cost_cents integer NOT NULL CHECK (max_cost_cents > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  risk_ceiling_cents integer NOT NULL,
  duration_days integer NOT NULL CHECK (duration_days BETWEEN 1 AND 30),
  hypothesis text NOT NULL CHECK (char_length(btrim(hypothesis)) BETWEEN 5 AND 500),
  stop_rule text NOT NULL CHECK (char_length(btrim(stop_rule)) BETWEEN 5 AND 300),
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','arquivado')),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX radar_test_plans_project_idx ON public.radar_test_plans(project_id, created_at DESC);
CREATE INDEX radar_test_plans_offer_idx ON public.radar_test_plans(offer_id);

CREATE OR REPLACE FUNCTION public.radar_test_plans_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ceil_cents integer;
  ceil_currency text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.offer_id := OLD.offer_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT o.project_id INTO NEW.project_id FROM public.market_radar_offers o WHERE o.id = NEW.offer_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'offer_not_found'; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  SELECT c.max_test_cost_cents, c.currency INTO ceil_cents, ceil_currency FROM public.radar_risk_ceilings c WHERE c.project_id = NEW.project_id;
  IF ceil_cents IS NULL THEN RAISE EXCEPTION 'risk_ceiling_missing'; END IF;
  IF NEW.currency IS DISTINCT FROM ceil_currency THEN RAISE EXCEPTION 'risk_ceiling_currency_mismatch'; END IF;
  IF NEW.status = 'rascunho' AND NEW.max_cost_cents > ceil_cents THEN RAISE EXCEPTION 'test_plan_exceeds_risk_ceiling'; END IF;
  NEW.risk_ceiling_cents := ceil_cents;
  NEW.hypothesis := btrim(NEW.hypothesis);
  NEW.stop_rule := btrim(NEW.stop_rule);
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.radar_test_plans_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER radar_test_plans_fill BEFORE INSERT OR UPDATE ON public.radar_test_plans
FOR EACH ROW EXECUTE FUNCTION public.radar_test_plans_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.radar_test_plans TO authenticated;
GRANT ALL ON public.radar_test_plans TO service_role;
ALTER TABLE public.radar_test_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY test_plan_read ON public.radar_test_plans FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY test_plan_insert ON public.radar_test_plans FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY test_plan_update ON public.radar_test_plans FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY test_plan_delete ON public.radar_test_plans FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- The project's own commercial dates (added next to Nager.Date holidays).
CREATE TABLE public.radar_custom_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  country_code text NOT NULL REFERENCES public.radar_countries(iso2),
  date date NOT NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX radar_custom_dates_project_idx ON public.radar_custom_dates(project_id, date);

CREATE OR REPLACE FUNCTION public.radar_custom_dates_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.name := btrim(NEW.name);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.radar_custom_dates_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER radar_custom_dates_fill BEFORE INSERT OR UPDATE ON public.radar_custom_dates
FOR EACH ROW EXECUTE FUNCTION public.radar_custom_dates_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.radar_custom_dates TO authenticated;
GRANT ALL ON public.radar_custom_dates TO service_role;
ALTER TABLE public.radar_custom_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY custom_dates_read ON public.radar_custom_dates FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY custom_dates_insert ON public.radar_custom_dates FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY custom_dates_update ON public.radar_custom_dates FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY custom_dates_delete ON public.radar_custom_dates FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- F5: collections stream to the browser so counters, sweep and pulses follow real runs.
ALTER PUBLICATION supabase_realtime ADD TABLE public.radar_collections;