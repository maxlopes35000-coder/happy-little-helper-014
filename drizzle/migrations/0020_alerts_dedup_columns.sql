ALTER TABLE public.alerts
  ADD COLUMN IF NOT EXISTS rule_id text,
  ADD COLUMN IF NOT EXISTS fingerprint text,
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS window_key text;

CREATE INDEX IF NOT EXISTS alerts_project_rule_idx ON public.alerts(project_id, rule_id, created_at DESC);

-- Non-partial so the app's upsert (onConflict project_id,fingerprint) can match it; NULL fingerprints stay distinct.
DROP INDEX IF EXISTS public.alerts_project_fingerprint_idx;
CREATE UNIQUE INDEX alerts_project_fingerprint_idx ON public.alerts(project_id, fingerprint);