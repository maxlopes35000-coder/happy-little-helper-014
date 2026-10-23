-- B3: collections of ad references (Biblioteca de Anúncios). Stores links + NINJA structural analysis only; never third-party creative files or copy.
CREATE OR REPLACE FUNCTION public.can_write_project(_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  select exists (
    select 1 from public.projects p
    join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid()
      and m.role in ('Owner','Admin','Manager','Analyst','Operator')
  );
$$;
REVOKE ALL ON FUNCTION public.can_write_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_write_project(uuid) TO authenticated, service_role;

CREATE TABLE public.ad_reference_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ad_reference_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.ad_reference_collections(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('meta_ad_library','manual_import')),
  library_id text CHECK (library_id IS NULL OR library_id ~ '^[0-9]{5,25}$'),
  library_url text CHECK (library_url IS NULL OR library_url ~ '^https://'),
  page_name text CHECK (page_name IS NULL OR char_length(page_name) <= 200),
  media_type text,
  platforms text[] NOT NULL DEFAULT '{}',
  structure jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (library_id IS NOT NULL OR library_url IS NOT NULL)
);

CREATE INDEX ad_reference_collections_project_idx ON public.ad_reference_collections(project_id, created_at DESC);
CREATE INDEX ad_reference_collections_workspace_idx ON public.ad_reference_collections(workspace_id);
CREATE INDEX ad_reference_items_collection_idx ON public.ad_reference_items(collection_id, created_at DESC);
CREATE INDEX ad_reference_items_project_idx ON public.ad_reference_items(project_id);
CREATE UNIQUE INDEX ad_reference_items_unique_ad ON public.ad_reference_items(collection_id, library_id) WHERE library_id IS NOT NULL;

-- workspace_id / project_id are always derived server-side, never trusted from the client.
CREATE OR REPLACE FUNCTION public.ad_reference_collections_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.name := btrim(NEW.name);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.ad_reference_items_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  SELECT c.project_id, c.workspace_id INTO NEW.project_id, NEW.workspace_id
  FROM public.ad_reference_collections c WHERE c.id = NEW.collection_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'collection_not_found'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.ad_reference_collections_fill() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ad_reference_items_fill() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ad_reference_collections_fill BEFORE INSERT OR UPDATE ON public.ad_reference_collections
FOR EACH ROW EXECUTE FUNCTION public.ad_reference_collections_fill();
CREATE TRIGGER ad_reference_items_fill BEFORE INSERT OR UPDATE ON public.ad_reference_items
FOR EACH ROW EXECUTE FUNCTION public.ad_reference_items_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_reference_collections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_reference_items TO authenticated;
GRANT ALL ON public.ad_reference_collections TO service_role;
GRANT ALL ON public.ad_reference_items TO service_role;

ALTER TABLE public.ad_reference_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_reference_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY ad_ref_collections_read ON public.ad_reference_collections FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY ad_ref_collections_insert ON public.ad_reference_collections FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY ad_ref_collections_update ON public.ad_reference_collections FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY ad_ref_collections_delete ON public.ad_reference_collections FOR DELETE TO authenticated USING (public.can_write_project(project_id));

CREATE POLICY ad_ref_items_read ON public.ad_reference_items FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY ad_ref_items_insert ON public.ad_reference_items FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY ad_ref_items_update ON public.ad_reference_items FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY ad_ref_items_delete ON public.ad_reference_items FOR DELETE TO authenticated USING (public.can_write_project(project_id));
