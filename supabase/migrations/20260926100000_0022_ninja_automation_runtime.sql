-- NINJA AUTOMATION + ALERT RUNTIME
create table public.automation_workflows (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  enabled boolean not null default true,
  trigger jsonb not null,
  conditions jsonb not null default '[]'::jsonb,
  wait_minutes integer not null default 0 check (wait_minutes >= 0 and wait_minutes <= 525600),
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.automation_executions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workflow_id uuid not null references public.automation_workflows(id) on delete cascade,
  event_id text not null,
  status text not null default 'pending',
  matched boolean not null default false,
  actions jsonb not null default '[]'::jsonb,
  scheduled_for timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create index automation_workflows_project_idx on public.automation_workflows(project_id, created_at);
create index automation_executions_project_idx on public.automation_executions(project_id, created_at);
create index automation_executions_workflow_idx on public.automation_executions(workflow_id, created_at);

grant select, insert, update, delete on public.automation_workflows, public.automation_executions to authenticated;
grant all on public.automation_workflows, public.automation_executions to service_role;

alter table public.automation_workflows enable row level security;
alter table public.automation_executions enable row level security;

create policy "aw_all" on public.automation_workflows for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create policy "ae_all" on public.automation_executions for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create or replace function public.set_automation_workflow_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger automation_workflows_updated_at
before update on public.automation_workflows
for each row execute function public.set_automation_workflow_updated_at();

create index alerts_unresolved_project_idx on public.alerts(project_id, resolved, created_at);
