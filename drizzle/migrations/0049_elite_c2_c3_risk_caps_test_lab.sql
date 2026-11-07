ALTER TABLE public.radar_risk_ceilings
  ADD COLUMN IF NOT EXISTS daily_cap_cents integer CHECK (daily_cap_cents IS NULL OR daily_cap_cents > 0),
  ADD COLUMN IF NOT EXISTS weekly_cap_cents integer CHECK (weekly_cap_cents IS NULL OR weekly_cap_cents > 0),
  ADD COLUMN IF NOT EXISTS monthly_cap_cents integer CHECK (monthly_cap_cents IS NULL OR monthly_cap_cents > 0);

ALTER TABLE public.radar_test_plans
  ADD COLUMN IF NOT EXISTS evidence_level smallint CHECK (evidence_level IS NULL OR evidence_level BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS target_metric text CHECK (target_metric IS NULL OR char_length(target_metric) <= 200),
  ADD COLUMN IF NOT EXISTS cooling_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS ended_at timestamptz,
  ADD COLUMN IF NOT EXISTS result text CHECK (result IS NULL OR char_length(result) <= 1000),
  ADD COLUMN IF NOT EXISTS learning text CHECK (learning IS NULL OR char_length(learning) <= 500),
  ADD COLUMN IF NOT EXISTS outcome text CHECK (outcome IS NULL OR outcome IN ('acertou','errou','inconclusivo')),
  ADD COLUMN IF NOT EXISTS spent_cents integer CHECK (spent_cents IS NULL OR spent_cents >= 0),
  ADD COLUMN IF NOT EXISTS revenue_cents integer CHECK (revenue_cents IS NULL OR revenue_cents >= 0),
  ADD COLUMN IF NOT EXISTS escalation_justification text CHECK (escalation_justification IS NULL OR char_length(escalation_justification) <= 1000);

ALTER TABLE public.radar_test_plans DROP CONSTRAINT IF EXISTS radar_test_plans_status_check;
ALTER TABLE public.radar_test_plans ADD CONSTRAINT radar_test_plans_status_check
  CHECK (status IN ('rascunho','em_andamento','encerrado','arquivado'));

CREATE OR REPLACE FUNCTION public.radar_test_plans_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c record;
  committed_month bigint;
  committed_week bigint;
  prev_max integer;
  had_loss boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.offer_id := OLD.offer_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
    NEW.escalation_justification := COALESCE(NEW.escalation_justification, OLD.escalation_justification);
    -- Closed plans are a diary: only the learning text may still be edited.
    IF OLD.status = 'encerrado' AND NEW.status <> 'arquivado' THEN
      NEW.status := 'encerrado'; NEW.max_cost_cents := OLD.max_cost_cents; NEW.duration_days := OLD.duration_days;
      NEW.started_at := OLD.started_at; NEW.ended_at := OLD.ended_at; NEW.outcome := OLD.outcome;
      NEW.spent_cents := OLD.spent_cents; NEW.revenue_cents := OLD.revenue_cents;
    END IF;
    IF OLD.status IN ('em_andamento') AND NEW.status = 'rascunho' THEN RAISE EXCEPTION 'test_plan_cannot_go_back'; END IF;
    IF OLD.status = 'rascunho' AND NEW.status = 'encerrado' THEN RAISE EXCEPTION 'test_plan_not_started'; END IF;
  END IF;

  SELECT o.project_id INTO NEW.project_id FROM public.market_radar_offers o WHERE o.id = NEW.offer_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'offer_not_found'; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  SELECT * INTO c FROM public.radar_risk_ceilings rc WHERE rc.project_id = NEW.project_id;
  IF c.project_id IS NULL THEN RAISE EXCEPTION 'risk_ceiling_missing'; END IF;
  IF NEW.currency IS DISTINCT FROM c.currency THEN RAISE EXCEPTION 'risk_ceiling_currency_mismatch'; END IF;

  IF NEW.status IN ('rascunho','em_andamento') THEN
    IF NEW.max_cost_cents > c.max_test_cost_cents THEN RAISE EXCEPTION 'test_plan_exceeds_risk_ceiling'; END IF;
    IF c.daily_cap_cents IS NOT NULL AND ceil(NEW.max_cost_cents::numeric / NEW.duration_days) > c.daily_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_daily_cap';
    END IF;
    SELECT COALESCE(sum(t.max_cost_cents), 0) INTO committed_month FROM public.radar_test_plans t
      WHERE t.project_id = NEW.project_id AND t.id <> NEW.id AND t.status IN ('rascunho','em_andamento','encerrado')
        AND t.created_at >= date_trunc('month', now());
    IF c.monthly_cap_cents IS NOT NULL AND committed_month + NEW.max_cost_cents > c.monthly_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_monthly_cap';
    END IF;
    SELECT COALESCE(sum(t.max_cost_cents), 0) INTO committed_week FROM public.radar_test_plans t
      WHERE t.project_id = NEW.project_id AND t.id <> NEW.id AND t.status IN ('rascunho','em_andamento','encerrado')
        AND t.created_at >= date_trunc('week', now());
    IF c.weekly_cap_cents IS NOT NULL AND committed_week + NEW.max_cost_cents > c.weekly_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_weekly_cap';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'rascunho';
    NEW.cooling_started_at := NULL; NEW.started_at := NULL; NEW.ended_at := NULL;
    NEW.outcome := NULL; NEW.result := NULL; NEW.learning := NULL;
    -- Post-test first: a similar plan (same offer) still open or closed without learning blocks a new one.
    IF EXISTS (SELECT 1 FROM public.radar_test_plans t WHERE t.offer_id = NEW.offer_id
               AND (t.status = 'em_andamento' OR (t.status = 'encerrado' AND (t.learning IS NULL OR char_length(btrim(t.learning)) < 5)))) THEN
      RAISE EXCEPTION 'similar_test_needs_review';
    END IF;
    -- No doubling down to recover: after a loss in the last 30 days, a bigger plan needs a written reason.
    SELECT EXISTS (SELECT 1 FROM public.radar_test_plans t WHERE t.project_id = NEW.project_id AND t.status = 'encerrado'
                   AND t.ended_at >= now() - interval '30 days' AND COALESCE(t.spent_cents,0) > COALESCE(t.revenue_cents,0)) INTO had_loss;
    SELECT t.max_cost_cents INTO prev_max FROM public.radar_test_plans t WHERE t.project_id = NEW.project_id
      ORDER BY t.created_at DESC LIMIT 1;
    IF had_loss AND prev_max IS NOT NULL AND NEW.max_cost_cents > prev_max
       AND (NEW.escalation_justification IS NULL OR char_length(btrim(NEW.escalation_justification)) < 20) THEN
      RAISE EXCEPTION 'escalation_needs_justification';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'rascunho' AND NEW.status = 'em_andamento' THEN
    IF NEW.cooling_started_at IS NULL OR NEW.cooling_started_at > now() - interval '10 minutes' THEN
      RAISE EXCEPTION 'cooling_off_not_finished';
    END IF;
    NEW.started_at := now();
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'rascunho' AND NEW.cooling_started_at IS DISTINCT FROM OLD.cooling_started_at THEN
    NEW.cooling_started_at := now();
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'em_andamento' AND NEW.status = 'encerrado' THEN
    IF NEW.outcome IS NULL THEN RAISE EXCEPTION 'test_plan_needs_outcome'; END IF;
    IF NEW.learning IS NULL OR char_length(btrim(NEW.learning)) < 5 THEN RAISE EXCEPTION 'test_plan_needs_learning'; END IF;
    NEW.ended_at := now();
  END IF;

  NEW.risk_ceiling_cents := c.max_test_cost_cents;
  NEW.hypothesis := btrim(NEW.hypothesis);
  NEW.stop_rule := btrim(NEW.stop_rule);
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.radar_test_plans_fill() FROM PUBLIC, anon, authenticated;