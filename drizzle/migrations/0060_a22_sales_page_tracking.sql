CREATE TABLE public.sales_page_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.seo_pages(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  kind text NOT NULL CHECK (kind IN ('view','quiz_complete','cta_click')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sales_page_events_page_idx ON public.sales_page_events(page_id, created_at);
GRANT SELECT ON public.sales_page_events TO authenticated;
GRANT ALL ON public.sales_page_events TO service_role;
ALTER TABLE public.sales_page_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY sales_page_events_read ON public.sales_page_events FOR SELECT TO authenticated USING (public.can_access_project(project_id));

CREATE FUNCTION public.sales_page_track(_slug text, _kind text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.seo_pages; w uuid;
BEGIN
  IF _kind NOT IN ('view','quiz_complete','cta_click') OR _slug !~ '^[a-z0-9-]{1,120}$' THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.sales_page_publications WHERE slug = _slug) THEN RETURN false; END IF;
  SELECT * INTO p FROM public.seo_pages WHERE public_slug = _slug;
  IF NOT FOUND THEN RETURN false; END IF;
  IF (SELECT count(*) FROM public.sales_page_events WHERE page_id = p.id AND created_at >= date_trunc('day', now())) >= 5000 THEN RETURN false; END IF;
  SELECT workspace_id INTO w FROM public.projects WHERE id = p.project_id;
  INSERT INTO public.sales_page_events(page_id, project_id, workspace_id, kind) VALUES (p.id, p.project_id, w, _kind);
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.sales_page_track(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sales_page_track(text, text) TO anon, authenticated, service_role;