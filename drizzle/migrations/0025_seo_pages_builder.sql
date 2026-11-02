-- Sites e SEO: pages the user builds for their own site (sitemap is generated from these rows).
CREATE TABLE public.seo_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  site_url text NOT NULL CHECK (site_url ~ '^https://[a-z0-9.-]+(:[0-9]+)?$' AND char_length(site_url) <= 200),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$' AND char_length(slug) <= 120),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL CHECK (char_length(btrim(product_name)) BETWEEN 2 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 2000),
  title text CHECK (title IS NULL OR char_length(title) <= 70),
  meta_description text CHECK (meta_description IS NULL OR char_length(meta_description) <= 170),
  locale text NOT NULL DEFAULT 'pt-BR' CHECK (locale ~ '^[a-z]{2}-[A-Z]{2}$'),
  image_url text CHECK (image_url IS NULL OR (image_url ~* '^https://' AND char_length(image_url) <= 500)),
  price_cents integer CHECK (price_cents IS NULL OR price_cents > 0),
  currency text CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seo_pages_price_currency CHECK ((price_cents IS NULL) = (currency IS NULL)),
  CONSTRAINT seo_pages_unique_url UNIQUE (project_id, site_url, slug)
);
CREATE INDEX seo_pages_project_idx ON public.seo_pages(project_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.seo_pages_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.products pr WHERE pr.id = NEW.product_id AND pr.project_id = NEW.project_id) THEN
    RAISE EXCEPTION 'product_not_in_project';
  END IF;
  NEW.product_name := btrim(NEW.product_name);
  NEW.description := btrim(NEW.description);
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.seo_pages_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER seo_pages_fill BEFORE INSERT OR UPDATE ON public.seo_pages
FOR EACH ROW EXECUTE FUNCTION public.seo_pages_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.seo_pages TO authenticated;
GRANT ALL ON public.seo_pages TO service_role;
ALTER TABLE public.seo_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY seo_pages_read ON public.seo_pages FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY seo_pages_insert ON public.seo_pages FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY seo_pages_update ON public.seo_pages FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY seo_pages_delete ON public.seo_pages FOR DELETE TO authenticated USING (public.can_write_project(project_id));