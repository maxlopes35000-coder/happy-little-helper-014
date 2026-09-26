-- NINJA ALERT DEDUPLICATION
alter table public.alerts
  add column if not exists rule_id text,
  add column if not exists fingerprint text,
  add column if not exists source text,
  add column if not exists window_key text;

create index if not exists alerts_project_rule_idx
  on public.alerts(project_id, rule_id, created_at desc);

create unique index if not exists alerts_project_fingerprint_idx
  on public.alerts(project_id, fingerprint)
  where fingerprint is not null;