CREATE TABLE public.factory_memory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('personagem','cenario','identidade','prompt','roteiro','preferencia')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 4000),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX factory_memory_items_project_idx ON public.factory_memory_items(project_id, kind);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.factory_memory_items TO authenticated;
GRANT ALL ON public.factory_memory_items TO service_role;
ALTER TABLE public.factory_memory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY fmi_read ON public.factory_memory_items FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY fmi_write ON public.factory_memory_items FOR ALL TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id) AND (product_id IS NULL OR EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.project_id = factory_memory_items.project_id)));
CREATE TRIGGER fmi_scope BEFORE INSERT OR UPDATE ON public.factory_memory_items FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.production_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','aprovado')),
  version int NOT NULL DEFAULT 1,
  approved_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX production_briefs_project_idx ON public.production_briefs(project_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.production_briefs TO authenticated;
GRANT ALL ON public.production_briefs TO service_role;
ALTER TABLE public.production_briefs ENABLE ROW LEVEL SECURITY;
CREATE POLICY pb_read ON public.production_briefs FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY pb_write ON public.production_briefs FOR ALL TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id) AND (product_id IS NULL OR EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.project_id = production_briefs.project_id)));
CREATE TRIGGER pb_scope BEFORE INSERT OR UPDATE ON public.production_briefs FOR EACH ROW EXECUTE FUNCTION public.a19_scope();
CREATE FUNCTION public.pb_fill() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' AND NEW.fields IS DISTINCT FROM OLD.fields THEN
    NEW.version := OLD.version + 1;
    NEW.status := 'rascunho';
  END IF;
  IF NEW.status = 'aprovado' AND (TG_OP = 'INSERT' OR OLD.status <> 'aprovado') THEN NEW.approved_at := now();
  ELSIF NEW.status = 'rascunho' THEN NEW.approved_at := NULL;
  ELSE NEW.approved_at := OLD.approved_at; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER pb_fill BEFORE INSERT OR UPDATE ON public.production_briefs FOR EACH ROW EXECUTE FUNCTION public.pb_fill();