CREATE TABLE public.deliverable_kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  plan_id uuid NOT NULL UNIQUE REFERENCES public.offer_plans(id) ON DELETE CASCADE,
  document jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.deliverable_kits TO authenticated;
GRANT ALL ON public.deliverable_kits TO service_role;
ALTER TABLE public.deliverable_kits ENABLE ROW LEVEL SECURITY;
CREATE POLICY dk_read ON public.deliverable_kits FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY dk_ins ON public.deliverable_kits FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id) AND EXISTS (SELECT 1 FROM public.offer_plans p WHERE p.id = plan_id AND p.project_id = deliverable_kits.project_id));
CREATE POLICY dk_upd ON public.deliverable_kits FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id) AND EXISTS (SELECT 1 FROM public.offer_plans p WHERE p.id = plan_id AND p.project_id = deliverable_kits.project_id));
CREATE TRIGGER dk_scope BEFORE INSERT OR UPDATE ON public.deliverable_kits FOR EACH ROW EXECUTE FUNCTION public.a19_scope();