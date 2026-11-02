-- ───────────── My sites ─────────────
CREATE TABLE public.sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  base_url text NOT NULL CHECK (base_url ~ '^https://[a-z0-9.-]+\.[a-z]{2,}(:[0-9]+)?$' AND char_length(base_url) <= 300),
  last_check_at timestamptz,
  last_check jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sites TO authenticated;
GRANT ALL ON public.sites TO service_role;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX sites_project_url_uq ON public.sites (project_id, base_url);

CREATE OR REPLACE FUNCTION public.sites_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    -- Check results are written only by the server (no user session).
    IF auth.uid() IS NOT NULL THEN NEW.last_check := OLD.last_check; NEW.last_check_at := OLD.last_check_at; END IF;
    IF NEW.base_url IS DISTINCT FROM OLD.base_url THEN NEW.last_check := NULL; NEW.last_check_at := NULL; END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF auth.uid() IS NOT NULL THEN NEW.last_check := NULL; NEW.last_check_at := NULL; END IF;
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.base_url := lower(btrim(NEW.base_url));
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER sites_fill BEFORE INSERT OR UPDATE ON public.sites FOR EACH ROW EXECUTE FUNCTION public.sites_fill();

CREATE POLICY sites_read ON public.sites FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY sites_insert ON public.sites FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY sites_update ON public.sites FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY sites_delete ON public.sites FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- ───────────── Campaign drafts (wizard; never sent without a connected ad account) ─────────────
CREATE TABLE public.campaign_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  channel text NOT NULL CHECK (channel IN ('meta','google','tiktok')),
  objective text NOT NULL CHECK (objective IN ('sales','leads','traffic')),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  landing_url text CHECK (landing_url IS NULL OR (landing_url ~ '^https://' AND char_length(landing_url) <= 2000)),
  countries text[] NOT NULL DEFAULT '{}' CHECK (cardinality(countries) <= 50),
  daily_budget_cents integer CHECK (daily_budget_cents IS NULL OR daily_budget_cents BETWEEN 100 AND 100000000),
  currency text CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  audience_note text CHECK (audience_note IS NULL OR char_length(audience_note) <= 500),
  keywords text[] NOT NULL DEFAULT '{}' CHECK (cardinality(keywords) <= 200),
  headlines text[] NOT NULL DEFAULT '{}' CHECK (cardinality(headlines) <= 15),
  descriptions text[] NOT NULL DEFAULT '{}' CHECK (cardinality(descriptions) <= 5),
  prequal jsonb,
  prequal_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_drafts TO authenticated;
GRANT ALL ON public.campaign_drafts TO service_role;
ALTER TABLE public.campaign_drafts ENABLE ROW LEVEL SECURITY;
CREATE INDEX campaign_drafts_project_idx ON public.campaign_drafts (project_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.campaign_drafts_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE prod_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    -- The forecast is written only by the server; any content change makes it stale and clears it.
    IF auth.uid() IS NOT NULL THEN NEW.prequal := OLD.prequal; NEW.prequal_at := OLD.prequal_at; END IF;
    IF (NEW.channel, NEW.objective, NEW.landing_url, NEW.keywords, NEW.headlines, NEW.descriptions, NEW.audience_note)
       IS DISTINCT FROM (OLD.channel, OLD.objective, OLD.landing_url, OLD.keywords, OLD.headlines, OLD.descriptions, OLD.audience_note) THEN
      NEW.prequal := NULL; NEW.prequal_at := NULL;
    END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF auth.uid() IS NOT NULL THEN NEW.prequal := NULL; NEW.prequal_at := NULL; END IF;
  END IF;
  IF NEW.product_id IS NOT NULL THEN
    SELECT p.project_id INTO prod_project FROM public.products p WHERE p.id = NEW.product_id;
    IF prod_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  END IF;
  IF NEW.daily_budget_cents IS NOT NULL AND NEW.currency IS NULL THEN RAISE EXCEPTION 'currency_required'; END IF;
  NEW.name := btrim(NEW.name);
  NEW.audience_note := nullif(btrim(coalesce(NEW.audience_note, '')), '');
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER campaign_drafts_fill BEFORE INSERT OR UPDATE ON public.campaign_drafts FOR EACH ROW EXECUTE FUNCTION public.campaign_drafts_fill();

CREATE POLICY campaign_drafts_read ON public.campaign_drafts FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY campaign_drafts_insert ON public.campaign_drafts FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY campaign_drafts_update ON public.campaign_drafts FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY campaign_drafts_delete ON public.campaign_drafts FOR DELETE TO authenticated USING (public.can_write_project(project_id));
