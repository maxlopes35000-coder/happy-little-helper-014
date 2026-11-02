CREATE TABLE public.site_search_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL UNIQUE REFERENCES public.sites(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  property text,
  status text NOT NULL CHECK (status IN ('ok','escolher_propriedade','sem_propriedade','sem_acesso','nao_conectado','erro')),
  candidates text[] NOT NULL DEFAULT '{}',
  period_start date,
  period_end date,
  data jsonb,
  message text,
  refreshed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_search_snapshots TO authenticated;
GRANT ALL ON public.site_search_snapshots TO service_role;
ALTER TABLE public.site_search_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_search_snapshots_read ON public.site_search_snapshots FOR SELECT TO authenticated USING (public.can_access_project(project_id));

-- The tenant always comes from the site row, never from the writer.
CREATE OR REPLACE FUNCTION public.site_search_snapshots_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  SELECT s.project_id INTO NEW.project_id FROM public.sites s WHERE s.id = NEW.site_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'site_not_found'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER site_search_snapshots_fill BEFORE INSERT OR UPDATE ON public.site_search_snapshots FOR EACH ROW EXECUTE FUNCTION public.site_search_snapshots_fill();