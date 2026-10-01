create table if not exists public.media_control_rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null,
  provider_id text not null,
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  account_id text not null,
  enabled boolean not null default true,
  daily_spend_cap numeric(18,2),
  total_spend_cap numeric(18,2),
  pause_on_cap boolean not null default true,
  min_roas numeric(18,6),
  max_cpa numeric(18,2),
  max_cpc numeric(18,2),
  max_daily_increase_percent numeric(8,2) not null default 20,
  require_confirmation boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_control_rules_project_idx on public.media_control_rules(project_id);
create index if not exists media_control_rules_account_idx on public.media_control_rules(provider_id, account_id);

create table if not exists public.media_action_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null,
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  provider_id text not null,
  account_id text not null,
  campaign_id text,
  action text not null,
  mode text not null check (mode in ('preview','execute','auto_pause')),
  outcome text not null check (outcome in ('success','failure','blocked','dry_run')),
  request_fingerprint text,
  safe_metadata jsonb not null default '{}'::jsonb,
  error_code text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists media_action_logs_project_idx on public.media_action_logs(project_id, created_at desc);
create index if not exists media_action_logs_campaign_idx on public.media_action_logs(provider_id, account_id, campaign_id, created_at desc);

alter table public.media_control_rules enable row level security;
alter table public.media_action_logs enable row level security;

create policy media_control_rules_member_read on public.media_control_rules for select to authenticated
  using (exists (select 1 from public.organization_members om where om.organization_id = media_control_rules.organization_id and om.user_id = auth.uid()));
create policy media_action_logs_member_read on public.media_action_logs for select to authenticated
  using (exists (select 1 from public.organization_members om where om.organization_id = media_action_logs.organization_id and om.user_id = auth.uid()));

grant select on public.media_control_rules to authenticated;
grant select on public.media_action_logs to authenticated;
grant all on public.media_control_rules to service_role;
grant all on public.media_action_logs to service_role;