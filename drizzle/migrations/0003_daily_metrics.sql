-- Historical campaign metrics from official ad providers.
create table if not exists public.daily_metrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  channel text not null,
  metric_date date not null,
  spend_cents integer not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  conversions integer not null default 0,
  revenue_cents integer,
  source_observed_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (campaign_id, channel, metric_date)
);

create index if not exists daily_metrics_project_date_idx
  on public.daily_metrics (project_id, metric_date desc);

create index if not exists daily_metrics_campaign_date_idx
  on public.daily_metrics (campaign_id, metric_date desc);

grant select, insert, update, delete on public.daily_metrics to authenticated;
grant all on public.daily_metrics to service_role;

alter table public.daily_metrics enable row level security;

create policy "dm_all" on public.daily_metrics for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));
