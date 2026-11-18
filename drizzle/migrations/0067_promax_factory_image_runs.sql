CREATE TABLE public.factory_image_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  brief_id uuid REFERENCES public.production_briefs(id) ON DELETE SET NULL,
  asset_id uuid REFERENCES public.creator_assets(id) ON DELETE SET NULL,
  parent_id uuid REFERENCES public.factory_image_runs(id) ON DELETE SET NULL,
  mode text NOT NULL CHECK (mode IN ('texto','edicao','variacao','fundo')),
  purpose text NOT NULL DEFAULT 'livre' CHECK (char_length(purpose) <= 40),
  aspect text NOT NULL CHECK (aspect IN ('1:1','4:5','9:16','16:9')),
  prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 3 AND 2000),
  model text NOT NULL CHECK (char_length(model) <= 80),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX factory_image_runs_project_idx ON public.factory_image_runs(project_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.factory_image_runs TO authenticated;
GRANT ALL ON public.factory_image_runs TO service_role;
ALTER TABLE public.factory_image_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY fir_read ON public.factory_image_runs FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY fir_ins ON public.factory_image_runs FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id)
  AND (asset_id IS NULL OR EXISTS (SELECT 1 FROM public.creator_assets a WHERE a.id = asset_id AND a.project_id = factory_image_runs.project_id))
  AND (brief_id IS NULL OR EXISTS (SELECT 1 FROM public.production_briefs b WHERE b.id = brief_id AND b.project_id = factory_image_runs.project_id)));
CREATE POLICY fir_del ON public.factory_image_runs FOR DELETE TO authenticated USING (public.can_write_project(project_id));
CREATE TRIGGER fir_scope BEFORE INSERT ON public.factory_image_runs FOR EACH ROW EXECUTE FUNCTION public.a19_scope();