CREATE TABLE public.offer_plans (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), idea_id uuid REFERENCES public.offer_ideas(id) ON DELETE SET NULL, name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 140), status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','aprovada','em_producao','em_teste','escalando','pausada','encerrada')), blocks jsonb NOT NULL DEFAULT '{}'::jsonb, calc jsonb NOT NULL DEFAULT '{}'::jsonb, provider text, version int NOT NULL DEFAULT 1, created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX offer_plans_one_per_idea ON public.offer_plans(idea_id) WHERE idea_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE ON public.offer_plans TO authenticated; GRANT ALL ON public.offer_plans TO service_role;
ALTER TABLE public.offer_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY op_read ON public.offer_plans FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY op_ins ON public.offer_plans FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY op_upd ON public.offer_plans FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER op_scope BEFORE INSERT OR UPDATE ON public.offer_plans FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.offer_plan_versions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), plan_id uuid NOT NULL REFERENCES public.offer_plans(id) ON DELETE CASCADE, version int NOT NULL, snapshot jsonb NOT NULL, author text NOT NULL CHECK (author IN ('eu','ia','chat')), note text, created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.offer_plan_versions TO authenticated; GRANT ALL ON public.offer_plan_versions TO service_role;
ALTER TABLE public.offer_plan_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY opv_read ON public.offer_plan_versions FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY opv_ins ON public.offer_plan_versions FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id) AND EXISTS (SELECT 1 FROM public.offer_plans p WHERE p.id = plan_id AND p.project_id = offer_plan_versions.project_id));
CREATE TRIGGER opv_scope BEFORE INSERT ON public.offer_plan_versions FOR EACH ROW EXECUTE FUNCTION public.a19_scope();