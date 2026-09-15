-- NINJA TRACK 2.0 + ATTRIBUTION ENGINE
-- Canonical event vocabulary, deduplication, attribution touchpoints and model configuration.

create table if not exists public.attribution_touchpoints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  visitor_id text not null,
  session_id text,
  event_id text,
  event_name text not null,
  occurred_at timestamptz not null,
  source text,
  medium text,
  campaign text,
  term text,
  content text,
  click_id text,
  value_cents integer,
  currency text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.attribution_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  model text not null check (model in ('first_click','last_click','linear','position_based','time_decay')),
  touchpoint_id uuid references public.attribution_touchpoints(id) on delete set null,
  credit_bps integer not null check (credit_bps between 0 and 10000),
  revenue_cents integer not null default 0,
  currency text not null default 'BRL',
  created_at timestamptz not null default now(),
  unique (order_id, model, touchpoint_id)
);

create table if not exists public.attribution_settings (
  project_id uuid primary key references public.projects(id) on delete cascade,
  default_model text not null default 'last_click' check (default_model in ('first_click','last_click','linear','position_based','time_decay')),
  time_decay_half_life_hours integer not null default 168 check (time_decay_half_life_hours > 0),
  updated_at timestamptz not null default now()
);

create index if not exists attribution_touchpoints_project_time_idx on public.attribution_touchpoints (project_id, occurred_at);
create index if not exists attribution_touchpoints_order_time_idx on public.attribution_touchpoints (order_id, occurred_at);
create index if not exists attribution_touchpoints_visitor_time_idx on public.attribution_touchpoints (visitor_id, occurred_at);
create index if not exists attribution_results_project_model_idx on public.attribution_results (project_id, model);

-- Existing installs may already contain retry duplicates; keep one row before enforcing uniqueness.
delete from public.tracking_events a
using public.tracking_events b
where a.project_id = b.project_id
  and a.event_id = b.event_id
  and a.event_id is not null
  and a.id > b.id;

create unique index if not exists tracking_events_project_event_id_uidx
  on public.tracking_events (project_id, event_id)
  where event_id is not null;

grant select, insert, update, delete on
  public.attribution_touchpoints, public.attribution_results, public.attribution_settings
  to authenticated;
grant all on
  public.attribution_touchpoints, public.attribution_results, public.attribution_settings
  to service_role;

alter table public.attribution_touchpoints enable row level security;
alter table public.attribution_results enable row level security;
alter table public.attribution_settings enable row level security;

create policy "attribution_touchpoints_access"
on public.attribution_touchpoints for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "attribution_results_access"
on public.attribution_results for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "attribution_settings_access"
on public.attribution_settings for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

comment on table public.attribution_touchpoints is 'Canonical journey touchpoints used by NINJA attribution models.';
comment on table public.attribution_results is 'Persisted, auditable revenue credit by attribution model.';
