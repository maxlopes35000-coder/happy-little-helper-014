CREATE TABLE public.ad_test_creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
  plan_id uuid NOT NULL REFERENCES public.offer_plans(id) ON DELETE CASCADE,
  hook text NOT NULL CHECK (hook IN ('objecao','dor_voz','beneficio','mecanismo','data','prova_real','demonstracao')),
  format text NOT NULL CHECK (format IN ('1:1','4:5','9:16')),
  goal text NOT NULL DEFAULT 'venda' CHECK (goal IN ('venda','quiz','contato')),
  angle jsonb NOT NULL,
  headline text NOT NULL CHECK (char_length(headline) BETWEEN 1 AND 120),
  copies jsonb NOT NULL,
  results jsonb,
  results_source text CHECK (results_source IN ('MANUAL','OBSERVADO')),
  results_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ad_test_creatives_plan_idx ON public.ad_test_creatives(plan_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_test_creatives TO authenticated;
GRANT ALL ON public.ad_test_creatives TO service_role;
ALTER TABLE public.ad_test_creatives ENABLE ROW LEVEL SECURITY;
CREATE POLICY atc_read ON public.ad_test_creatives FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY atc_ins ON public.ad_test_creatives FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id) AND EXISTS (SELECT 1 FROM public.offer_plans p WHERE p.id = plan_id AND p.project_id = ad_test_creatives.project_id));
CREATE POLICY atc_upd ON public.ad_test_creatives FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY atc_del ON public.ad_test_creatives FOR DELETE TO authenticated USING (public.can_write_project(project_id));
CREATE TRIGGER atc_scope BEFORE INSERT OR UPDATE ON public.ad_test_creatives FOR EACH ROW EXECUTE FUNCTION public.a19_scope();
CREATE FUNCTION public.atc_results_source() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.results IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.results ELSE NULL END) THEN
    IF current_user NOT IN ('postgres','service_role') AND COALESCE(auth.role(),'') <> 'service_role' THEN NEW.results_source := CASE WHEN NEW.results IS NULL THEN NULL ELSE 'MANUAL' END; END IF;
    NEW.results_at := CASE WHEN NEW.results IS NULL THEN NULL ELSE now() END;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER atc_results BEFORE INSERT OR UPDATE ON public.ad_test_creatives FOR EACH ROW EXECUTE FUNCTION public.atc_results_source();