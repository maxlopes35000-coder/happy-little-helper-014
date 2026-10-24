-- Fase E.1 NINJA Profit: fixed/operating costs entered by the user (tools, team, services), prorated into the profit statement.
CREATE TABLE public.operating_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  category text NOT NULL DEFAULT 'ferramenta' CHECK (category IN ('ferramenta','equipe','servico','imposto_fixo','outro')),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000000000),
  currency text NOT NULL DEFAULT 'BRL' CHECK (currency ~ '^[A-Z]{3}$'),
  recurrence text NOT NULL DEFAULT 'mensal' CHECK (recurrence IN ('mensal','unico')),
  starts_on date NOT NULL DEFAULT CURRENT_DATE,
  ends_on date,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);

CREATE INDEX operating_costs_project_idx ON public.operating_costs(project_id, starts_on);
CREATE INDEX operating_costs_workspace_idx ON public.operating_costs(workspace_id);

CREATE OR REPLACE FUNCTION public.operating_costs_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.recurrence = 'unico' THEN NEW.ends_on := NULL; END IF;
  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.operating_costs_fill() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER operating_costs_fill BEFORE INSERT OR UPDATE ON public.operating_costs
FOR EACH ROW EXECUTE FUNCTION public.operating_costs_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.operating_costs TO authenticated;
GRANT ALL ON public.operating_costs TO service_role;

ALTER TABLE public.operating_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY operating_costs_read ON public.operating_costs FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY operating_costs_insert ON public.operating_costs FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY operating_costs_update ON public.operating_costs FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY operating_costs_delete ON public.operating_costs FOR DELETE TO authenticated USING (public.can_write_project(project_id));