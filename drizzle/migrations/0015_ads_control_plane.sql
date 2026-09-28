-- NINJA PROMAX — Ads control plane: guardrails, sync actions and auditable mutations.
create table if not exists public.campaign_guardrails (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  max_daily_spend_cents integer,
  max_total_spend_cents integer,
  auto_pause_on_limit boolean not null default true,
  auto_scale_enabled boolean not null default false,
  scale_min_roas numeric(12,4),
  scale_step_percent numeric(8,4) not null default 20,
  max_daily_budget_cents integer,
  min_daily_budget_cents integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, campaign_id),
  check (max_daily_spend_cents is null or max_daily_spend_cents >= 0),
  check (max_total_spend_cents is null or max_total_spend_cents >= 0),
  check (scale_min_roas is null or scale_min_roas >= 0),
  check (scale_step_percent >= 0 and scale_step_percent <= 100),
  check (max_daily_budget_cents is null or max_daily_budget_cents >= 0),
  check (min_daily_budget_cents >= 0)
);

create table if not exists public.ads_control_actions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  channel text not null,
  action text not null,
  reason text not null,
  evidence jsonb not null default '{}'::jsonb,
  status text not null default 'executed',
  provider_campaign_id text,
  created_at timestamptz not null default now()
);

create index if not exists campaign_guardrails_project_idx
  on public.campaign_guardrails(project_id, updated_at desc);
create index if not exists ads_control_actions_project_idx
  on public.ads_control_actions(project_id, created_at desc);
create index if not exists ads_control_actions_campaign_idx
  on public.ads_control_actions(campaign_id, created_at desc);

alter table public.campaign_guardrails enable row level security;
alter table public.ads_control_actions enable row level security;

create policy "campaign_guardrails_project_access" on public.campaign_guardrails
for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "ads_control_actions_project_access" on public.ads_control_actions
for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

grant select, insert, update, delete on public.campaign_guardrails to authenticated;
grant select on public.ads_control_actions to authenticated;
grant all on public.campaign_guardrails, public.ads_control_actions to service_role;
