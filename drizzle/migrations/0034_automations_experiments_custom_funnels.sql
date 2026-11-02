-- ───────────── Automations (rules + runs) ─────────────
CREATE TABLE public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  enabled boolean NOT NULL DEFAULT true,
  trigger_type text NOT NULL CHECK (trigger_type IN ('contact_created','contact_stage_changed','order_paid')),
  trigger_stage text CHECK (trigger_stage IS NULL OR trigger_stage IN ('lead','qualified','proposal','won','lost')),
  condition_source text CHECK (condition_source IS NULL OR char_length(condition_source) BETWEEN 1 AND 60),
  action_type text NOT NULL CHECK (action_type IN ('add_tag','set_stage','add_note','create_alert','send_message')),
  action_value text NOT NULL CHECK (char_length(action_value) BETWEEN 1 AND 1000),
  requires_approval boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_rules TO authenticated;
GRANT ALL ON public.automation_rules TO service_role;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
CREATE INDEX automation_rules_project_idx ON public.automation_rules (project_id, trigger_type) WHERE enabled;

CREATE OR REPLACE FUNCTION public.automation_rules_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.action_value := btrim(NEW.action_value);
  NEW.condition_source := nullif(lower(btrim(coalesce(NEW.condition_source, ''))), '');
  IF NEW.trigger_type <> 'contact_stage_changed' THEN NEW.trigger_stage := NULL; END IF;
  IF NEW.action_type = 'add_tag' AND char_length(NEW.action_value) > 40 THEN RAISE EXCEPTION 'tag_too_long'; END IF;
  IF NEW.action_type = 'set_stage' AND NEW.action_value NOT IN ('lead','qualified','proposal','won','lost') THEN RAISE EXCEPTION 'invalid_stage'; END IF;
  IF NEW.action_type = 'set_stage' AND NEW.trigger_type = 'contact_stage_changed' AND NEW.trigger_stage = NEW.action_value THEN RAISE EXCEPTION 'stage_loop'; END IF;
  IF NEW.action_type = 'create_alert' AND char_length(NEW.action_value) > 160 THEN RAISE EXCEPTION 'alert_too_long'; END IF;
  IF NEW.action_type = 'add_note' AND char_length(NEW.action_value) > 500 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  -- Messages always wait for a person: the app has no sending provider.
  IF NEW.action_type = 'send_message' THEN NEW.requires_approval := true; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER automation_rules_fill BEFORE INSERT OR UPDATE ON public.automation_rules FOR EACH ROW EXECUTE FUNCTION public.automation_rules_fill();

CREATE POLICY automation_rules_read ON public.automation_rules FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY automation_rules_insert ON public.automation_rules FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY automation_rules_update ON public.automation_rules FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY automation_rules_delete ON public.automation_rules FOR DELETE TO authenticated USING (public.can_write_project(project_id));

CREATE TABLE public.automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.automation_rules(id) ON DELETE SET NULL,
  rule_name text NOT NULL,
  trigger_type text NOT NULL,
  action_type text NOT NULL,
  action_value text NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  status text NOT NULL CHECK (status IN ('executed','pending_approval','approved','rejected','skipped','failed')),
  detail text,
  dedupe_key text NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.automation_runs TO authenticated;
GRANT ALL ON public.automation_runs TO service_role;
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX automation_runs_dedupe_uq ON public.automation_runs (rule_id, dedupe_key);
CREATE INDEX automation_runs_project_idx ON public.automation_runs (project_id, created_at DESC);
CREATE POLICY automation_runs_read ON public.automation_runs FOR SELECT TO authenticated USING (public.can_access_project(project_id));

-- Runs one low-risk action. Returns a short detail; raises on failure.
CREATE OR REPLACE FUNCTION public.automation_execute_action(_project uuid, _action text, _value text, _customer uuid, _run uuid, _rule uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n int;
BEGIN
  IF _action IN ('add_tag','set_stage','add_note') AND _customer IS NULL THEN RETURN 'skip:sem contato ligado'; END IF;
  IF _action = 'add_tag' THEN
    UPDATE public.customers SET tags = array_append(tags, _value)
      WHERE id = _customer AND project_id = _project AND NOT (_value = ANY(tags)) AND cardinality(tags) < 20;
    GET DIAGNOSTICS n = ROW_COUNT;
    RETURN CASE WHEN n = 1 THEN 'Etiqueta adicionada' ELSE 'Etiqueta já existia ou limite de 20 atingido' END;
  ELSIF _action = 'set_stage' THEN
    UPDATE public.customers SET stage = _value WHERE id = _customer AND project_id = _project;
    RETURN 'Etapa alterada';
  ELSIF _action = 'add_note' THEN
    INSERT INTO public.customer_interactions (customer_id, project_id, kind, body) VALUES (_customer, _project, 'note', left('[Automação] ' || _value, 2000));
    RETURN 'Anotação registrada no contato';
  ELSIF _action = 'create_alert' THEN
    INSERT INTO public.alerts (project_id, title, detail, severity, source, rule_id, fingerprint)
      VALUES (_project, left(_value, 160), 'Criado por uma automação do projeto.', 'info', 'automation', 'automation:' || coalesce(_rule::text, 'removida'), 'automation:' || _run::text)
      ON CONFLICT DO NOTHING;
    RETURN 'Alerta criado';
  END IF;
  RAISE EXCEPTION 'action_not_executable';
END $$;
REVOKE ALL ON FUNCTION public.automation_execute_action(uuid, text, text, uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.automation_fire(_project uuid, _trigger text, _customer uuid, _order uuid, _stage text, _dedupe text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.automation_rules; src text; consent text; run_id uuid; st text; det text;
BEGIN
  -- Automations never chain: actions taken by an automation do not trigger other automations.
  IF coalesce(current_setting('app.automation_running', true), 'off') = 'on' THEN RETURN; END IF;
  PERFORM set_config('app.automation_running', 'on', true);
  IF _customer IS NOT NULL THEN
    SELECT lower(c.first_source), c.consent_status INTO src, consent FROM public.customers c WHERE c.id = _customer;
  END IF;
  FOR r IN SELECT * FROM public.automation_rules WHERE project_id = _project AND enabled AND trigger_type = _trigger ORDER BY created_at LOOP
    IF r.trigger_stage IS NOT NULL AND r.trigger_stage IS DISTINCT FROM _stage THEN CONTINUE; END IF;
    IF r.condition_source IS NOT NULL AND r.condition_source IS DISTINCT FROM src THEN CONTINUE; END IF;
    BEGIN
      INSERT INTO public.automation_runs (project_id, rule_id, rule_name, trigger_type, action_type, action_value, customer_id, order_id, status, dedupe_key)
        VALUES (_project, r.id, r.name, _trigger, r.action_type, r.action_value, _customer, _order, 'pending_approval', _dedupe)
        ON CONFLICT (rule_id, dedupe_key) DO NOTHING
        RETURNING id INTO run_id;
      IF run_id IS NULL THEN CONTINUE; END IF;
      IF r.action_type = 'send_message' THEN
        IF consent IS DISTINCT FROM 'granted' THEN st := 'skipped'; det := 'Contato não aceitou receber mensagens';
        ELSE st := 'pending_approval'; det := 'Aguardando sua aprovação'; END IF;
      ELSIF r.requires_approval THEN
        st := 'pending_approval'; det := 'Aguardando sua aprovação';
      ELSE
        det := public.automation_execute_action(_project, r.action_type, r.action_value, _customer, run_id, r.id);
        IF det LIKE 'skip:%' THEN st := 'skipped'; det := substr(det, 6); ELSE st := 'executed'; END IF;
      END IF;
      UPDATE public.automation_runs SET status = st, detail = det WHERE id = run_id;
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO public.automation_runs (project_id, rule_id, rule_name, trigger_type, action_type, action_value, customer_id, order_id, status, detail, dedupe_key)
        VALUES (_project, r.id, r.name, _trigger, r.action_type, r.action_value, _customer, _order, 'failed', left(SQLERRM, 200), _dedupe)
        ON CONFLICT (rule_id, dedupe_key) DO NOTHING;
    END;
    run_id := NULL;
  END LOOP;
  PERFORM set_config('app.automation_running', 'off', true);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.automation_running', 'off', true);
END $$;
REVOKE ALL ON FUNCTION public.automation_fire(uuid, text, uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.automation_on_customer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.automation_fire(NEW.project_id, 'contact_created', NEW.id, NULL, NEW.stage, 'contact:' || NEW.id::text);
  ELSIF NEW.stage IS DISTINCT FROM OLD.stage THEN
    PERFORM public.automation_fire(NEW.project_id, 'contact_stage_changed', NEW.id, NULL, NEW.stage, 'stage:' || NEW.id::text || ':' || NEW.stage || ':' || txid_current()::text);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER automation_on_customer_insert AFTER INSERT ON public.customers FOR EACH ROW EXECUTE FUNCTION public.automation_on_customer();
CREATE TRIGGER automation_on_customer_stage AFTER UPDATE OF stage ON public.customers FOR EACH ROW EXECUTE FUNCTION public.automation_on_customer();

CREATE OR REPLACE FUNCTION public.automation_on_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'paid' AND NEW.data_kind = 'OBSERVED' AND NEW.customer_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
    PERFORM public.automation_fire(NEW.project_id, 'order_paid', NEW.customer_id, NEW.id, NULL, 'order:' || NEW.id::text);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER automation_on_order_paid AFTER INSERT OR UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.automation_on_order();

CREATE OR REPLACE FUNCTION public.decide_automation_run(_run_id uuid, _approve boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE run public.automation_runs; consent text; det text; st text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO run FROM public.automation_runs WHERE id = _run_id FOR UPDATE;
  IF NOT FOUND OR NOT public.can_write_project(run.project_id) THEN RAISE EXCEPTION 'run_not_found'; END IF;
  IF run.status <> 'pending_approval' THEN RAISE EXCEPTION 'run_already_decided'; END IF;
  IF NOT _approve THEN
    st := 'rejected'; det := 'Recusado por uma pessoa';
  ELSIF run.action_type = 'send_message' THEN
    SELECT c.consent_status INTO consent FROM public.customers c WHERE c.id = run.customer_id;
    IF consent IS DISTINCT FROM 'granted' THEN st := 'skipped'; det := 'Contato não aceita mais mensagens';
    ELSE st := 'approved'; det := 'Aprovado. Envie a mensagem você mesmo: o app ainda não envia mensagens.'; END IF;
  ELSE
    PERFORM set_config('app.automation_running', 'on', true);
    det := public.automation_execute_action(run.project_id, run.action_type, run.action_value, run.customer_id, run.id, run.rule_id);
    PERFORM set_config('app.automation_running', 'off', true);
    IF det LIKE 'skip:%' THEN st := 'skipped'; det := substr(det, 6); ELSE st := 'executed'; END IF;
  END IF;
  UPDATE public.automation_runs SET status = st, detail = det, decided_by = auth.uid(), decided_at = now() WHERE id = run.id;
  RETURN st;
END $$;
REVOKE ALL ON FUNCTION public.decide_automation_run(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_automation_run(uuid, boolean) TO authenticated;

CREATE TRIGGER audit_automation_rules AFTER INSERT OR UPDATE OR DELETE ON public.automation_rules FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();

-- ───────────── Experiments (A/B) ─────────────
CREATE TABLE public.experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  hypothesis text CHECK (hypothesis IS NULL OR char_length(hypothesis) <= 500),
  source text NOT NULL CHECK (source IN ('campaigns','manual')),
  variant_a_label text NOT NULL DEFAULT 'A' CHECK (char_length(variant_a_label) BETWEEN 1 AND 60),
  variant_b_label text NOT NULL DEFAULT 'B' CHECK (char_length(variant_b_label) BETWEEN 1 AND 60),
  campaign_a_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  campaign_b_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  min_sample_per_variant integer NOT NULL DEFAULT 100 CHECK (min_sample_per_variant BETWEEN 30 AND 1000000),
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','finished')),
  started_on date NOT NULL DEFAULT current_date,
  ended_on date,
  decision_note text CHECK (decision_note IS NULL OR char_length(decision_note) <= 500),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.experiments TO authenticated;
GRANT ALL ON public.experiments TO service_role;
ALTER TABLE public.experiments ENABLE ROW LEVEL SECURITY;
CREATE INDEX experiments_project_idx ON public.experiments (project_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.experiments_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ok int;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.source := OLD.source; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    NEW.campaign_a_id := OLD.campaign_a_id; NEW.campaign_b_id := OLD.campaign_b_id;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF NEW.source = 'campaigns' THEN
      IF NEW.campaign_a_id IS NULL OR NEW.campaign_b_id IS NULL OR NEW.campaign_a_id = NEW.campaign_b_id THEN RAISE EXCEPTION 'two_campaigns_required'; END IF;
      SELECT count(*) INTO ok FROM public.campaigns c WHERE c.id IN (NEW.campaign_a_id, NEW.campaign_b_id) AND c.project_id = NEW.project_id AND c.data_kind <> 'DEMO';
      IF ok <> 2 THEN RAISE EXCEPTION 'campaign_not_in_project'; END IF;
    ELSE
      NEW.campaign_a_id := NULL; NEW.campaign_b_id := NULL;
    END IF;
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.hypothesis := nullif(btrim(coalesce(NEW.hypothesis, '')), '');
  NEW.decision_note := nullif(btrim(coalesce(NEW.decision_note, '')), '');
  NEW.variant_a_label := btrim(NEW.variant_a_label);
  NEW.variant_b_label := btrim(NEW.variant_b_label);
  IF NEW.started_on > current_date + 1 THEN RAISE EXCEPTION 'start_in_future'; END IF;
  IF NEW.status = 'finished' AND NEW.ended_on IS NULL THEN NEW.ended_on := current_date; END IF;
  IF NEW.status = 'running' THEN NEW.ended_on := NULL; END IF;
  IF NEW.ended_on IS NOT NULL AND NEW.ended_on < NEW.started_on THEN RAISE EXCEPTION 'end_before_start'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER experiments_fill BEFORE INSERT OR UPDATE ON public.experiments FOR EACH ROW EXECUTE FUNCTION public.experiments_fill();

CREATE POLICY experiments_read ON public.experiments FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY experiments_insert ON public.experiments FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY experiments_update ON public.experiments FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY experiments_delete ON public.experiments FOR DELETE TO authenticated USING (public.can_write_project(project_id));

CREATE TABLE public.experiment_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES public.experiments(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  variant text NOT NULL CHECK (variant IN ('A','B')),
  sample_size integer NOT NULL CHECK (sample_size BETWEEN 1 AND 1000000000),
  conversions integer NOT NULL CHECK (conversions >= 0),
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  created_by uuid,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CHECK (conversions <= sample_size)
);
GRANT SELECT, INSERT, DELETE ON public.experiment_results TO authenticated;
GRANT ALL ON public.experiment_results TO service_role;
ALTER TABLE public.experiment_results ENABLE ROW LEVEL SECURITY;
CREATE INDEX experiment_results_exp_idx ON public.experiment_results (experiment_id, recorded_at DESC);

CREATE OR REPLACE FUNCTION public.experiment_results_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE e public.experiments;
BEGIN
  SELECT * INTO e FROM public.experiments WHERE id = NEW.experiment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'experiment_not_found'; END IF;
  IF e.source <> 'manual' THEN RAISE EXCEPTION 'results_come_from_campaigns'; END IF;
  IF e.status <> 'running' THEN RAISE EXCEPTION 'experiment_finished'; END IF;
  NEW.project_id := e.project_id;
  NEW.created_by := auth.uid();
  NEW.recorded_at := now();
  NEW.note := nullif(btrim(coalesce(NEW.note, '')), '');
  RETURN NEW;
END $$;
CREATE TRIGGER experiment_results_fill BEFORE INSERT ON public.experiment_results FOR EACH ROW EXECUTE FUNCTION public.experiment_results_fill();

CREATE POLICY experiment_results_read ON public.experiment_results FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY experiment_results_insert ON public.experiment_results FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY experiment_results_delete ON public.experiment_results FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- ───────────── Custom funnels ─────────────
CREATE TABLE public.custom_funnels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  window_days integer NOT NULL DEFAULT 30 CHECK (window_days BETWEEN 1 AND 90),
  steps jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_funnels TO authenticated;
GRANT ALL ON public.custom_funnels TO service_role;
ALTER TABLE public.custom_funnels ENABLE ROW LEVEL SECURITY;
CREATE INDEX custom_funnels_project_idx ON public.custom_funnels (project_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.custom_funnels_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  IF jsonb_typeof(NEW.steps) <> 'array' OR jsonb_array_length(NEW.steps) NOT BETWEEN 2 AND 8 THEN RAISE EXCEPTION 'steps_between_2_and_8'; END IF;
  FOR s IN SELECT * FROM jsonb_array_elements(NEW.steps) LOOP
    IF jsonb_typeof(s) <> 'object'
       OR coalesce(char_length(btrim(s->>'label')), 0) NOT BETWEEN 1 AND 60
       OR coalesce(s->>'event_name', '') !~ '^[a-z0-9_]{1,60}$'
       OR (s ? 'url_contains' AND s->>'url_contains' IS NOT NULL AND char_length(s->>'url_contains') > 200) THEN
      RAISE EXCEPTION 'invalid_step';
    END IF;
  END LOOP;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER custom_funnels_fill BEFORE INSERT OR UPDATE ON public.custom_funnels FOR EACH ROW EXECUTE FUNCTION public.custom_funnels_fill();

CREATE POLICY custom_funnels_read ON public.custom_funnels FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY custom_funnels_insert ON public.custom_funnels FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY custom_funnels_update ON public.custom_funnels FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY custom_funnels_delete ON public.custom_funnels FOR DELETE TO authenticated USING (public.can_write_project(project_id));
