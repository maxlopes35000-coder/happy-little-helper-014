-- Fase D: Ninja Income Discovery — income opportunities the user found, with a rule-based anti-fraud checklist.
CREATE TABLE public.income_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  kind text NOT NULL DEFAULT 'afiliado' CHECK (kind IN ('afiliado','marketplace','servico','infoproduto','produto_fisico','outro')),
  source_url text CHECK (source_url IS NULL OR (char_length(source_url) <= 500 AND source_url ~* '^https://')),
  commission_text text CHECK (commission_text IS NULL OR char_length(commission_text) <= 200),
  payout_terms text CHECK (payout_terms IS NULL OR char_length(payout_terms) <= 300),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 2000),
  red_flags jsonb NOT NULL DEFAULT '{}'::jsonb,
  risk_level text NOT NULL DEFAULT 'nao_avaliado' CHECK (risk_level IN ('nao_avaliado','baixo','atencao','alto')),
  status text NOT NULL DEFAULT 'investigar' CHECK (status IN ('investigar','em_analise','aprovada','descartada')),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX income_opportunities_project_idx ON public.income_opportunities(project_id, updated_at DESC);
CREATE INDEX income_opportunities_workspace_idx ON public.income_opportunities(workspace_id);

-- Tenant columns are derived server-side; risk level is recomputed from the checklist (mirrors src/services/income-discovery.ts)
-- and approval is refused unless the risk is 'baixo' or 'atencao'.
CREATE OR REPLACE FUNCTION public.income_opportunities_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  crit text[] := ARRAY['taxa_entrada','ganho_recrutamento','renda_garantida','dados_sensiveis'];
  warn text[] := ARRAY['sem_empresa','sem_termos','pressao','pagamento_cripto','reclamacoes'];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF jsonb_typeof(NEW.red_flags) IS DISTINCT FROM 'object' THEN NEW.red_flags := '{}'::jsonb; END IF;

  IF EXISTS (SELECT 1 FROM unnest(crit) k WHERE NEW.red_flags->>k = 'sim') THEN
    NEW.risk_level := 'alto';
  ELSIF EXISTS (SELECT 1 FROM unnest(crit || warn) k WHERE coalesce(NEW.red_flags->>k, '') NOT IN ('sim','nao')) THEN
    NEW.risk_level := 'nao_avaliado';
  ELSIF EXISTS (SELECT 1 FROM unnest(warn) k WHERE NEW.red_flags->>k = 'sim') THEN
    NEW.risk_level := 'atencao';
  ELSE
    NEW.risk_level := 'baixo';
  END IF;

  IF NEW.status = 'aprovada' AND NEW.risk_level NOT IN ('baixo','atencao') THEN
    RAISE EXCEPTION 'approval_blocked_by_risk';
  END IF;

  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.income_opportunities_fill() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER income_opportunities_fill BEFORE INSERT OR UPDATE ON public.income_opportunities
FOR EACH ROW EXECUTE FUNCTION public.income_opportunities_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.income_opportunities TO authenticated;
GRANT ALL ON public.income_opportunities TO service_role;

ALTER TABLE public.income_opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY income_read ON public.income_opportunities FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY income_insert ON public.income_opportunities FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY income_update ON public.income_opportunities FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY income_delete ON public.income_opportunities FOR DELETE TO authenticated USING (public.can_write_project(project_id));