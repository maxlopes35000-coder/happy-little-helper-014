-- M1 Avaliar: viability assessments (margin hypotheses, ROI gate, product validation checklist) per project.
CREATE TABLE public.product_viability_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  mode text NOT NULL DEFAULT 'own' CHECK (mode IN ('own','affiliate')),
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  test_results jsonb NOT NULL DEFAULT '{}'::jsonb,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  manual_stage text CHECK (manual_stage IS NULL OR manual_stage IN ('em_teste','validado_criterio','suspenso')),
  validation_criterion text CHECK (validation_criterion IS NULL OR char_length(validation_criterion) <= 500),
  validation_period text CHECK (validation_period IS NULL OR char_length(validation_period) <= 120),
  gate_decision text NOT NULL DEFAULT 'dados_insuficientes',
  validation_status text NOT NULL DEFAULT 'nao_avaliado',
  next_action text CHECK (next_action IS NULL OR char_length(next_action) <= 500),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.product_viability_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.product_viability_assessments(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  gate_decision text NOT NULL,
  validation_status text NOT NULL,
  changed_by uuid,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX product_viability_assessments_project_idx ON public.product_viability_assessments(project_id, updated_at DESC);
CREATE INDEX product_viability_assessments_workspace_idx ON public.product_viability_assessments(workspace_id);
CREATE INDEX product_viability_assessments_product_idx ON public.product_viability_assessments(product_id);
CREATE INDEX product_viability_history_assessment_idx ON public.product_viability_history(assessment_id, changed_at DESC);
CREATE INDEX product_viability_history_project_idx ON public.product_viability_history(project_id);

-- Tenant columns are derived server-side; a linked product must belong to the same project.
CREATE OR REPLACE FUNCTION public.product_viability_assessments_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.products pr WHERE pr.id = NEW.product_id AND pr.project_id = NEW.project_id
  ) THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.product_viability_assessments_log()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.gate_decision IS DISTINCT FROM OLD.gate_decision OR NEW.validation_status IS DISTINCT FROM OLD.validation_status THEN
    INSERT INTO public.product_viability_history(assessment_id, project_id, gate_decision, validation_status, changed_by)
    VALUES (NEW.id, NEW.project_id, NEW.gate_decision, NEW.validation_status, auth.uid());
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.product_viability_assessments_fill() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.product_viability_assessments_log() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER product_viability_assessments_fill BEFORE INSERT OR UPDATE ON public.product_viability_assessments
FOR EACH ROW EXECUTE FUNCTION public.product_viability_assessments_fill();
CREATE TRIGGER product_viability_assessments_log AFTER INSERT OR UPDATE ON public.product_viability_assessments
FOR EACH ROW EXECUTE FUNCTION public.product_viability_assessments_log();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_viability_assessments TO authenticated;
GRANT ALL ON public.product_viability_assessments TO service_role;
GRANT SELECT ON public.product_viability_history TO authenticated;
GRANT ALL ON public.product_viability_history TO service_role;

ALTER TABLE public.product_viability_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_viability_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY viability_read ON public.product_viability_assessments FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY viability_insert ON public.product_viability_assessments FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY viability_update ON public.product_viability_assessments FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY viability_delete ON public.product_viability_assessments FOR DELETE TO authenticated USING (public.can_write_project(project_id));
CREATE POLICY viability_history_read ON public.product_viability_history FOR SELECT TO authenticated USING (public.can_access_project(project_id));