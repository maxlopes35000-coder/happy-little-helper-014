alter table public.integration_connections
  add column if not exists refresh_attempts integer not null default 0,
  add column if not exists next_refresh_at timestamptz,
  add column if not exists last_refresh_at timestamptz,
  add column if not exists last_sync_at timestamptz,
  add column if not exists sync_status text not null default 'never';

alter table public.integration_connections
  drop constraint if exists integration_connections_sync_status_check;
alter table public.integration_connections
  add constraint integration_connections_sync_status_check
  check (sync_status in ('never','running','healthy','stale','error'));

create table if not exists public.integration_audit_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  connection_id uuid references public.integration_connections(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  provider_id text not null,
  action text not null,
  outcome text not null check (outcome in ('success','failure','blocked')),
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists integration_audit_project_created_idx on public.integration_audit_logs(project_id, created_at desc);
create index if not exists integration_audit_connection_created_idx on public.integration_audit_logs(connection_id, created_at desc);

alter table public.integration_audit_logs enable row level security;
grant all on public.integration_audit_logs to service_role;

create policy "integration audit project members read"
on public.integration_audit_logs for select to authenticated
using (public.can_access_project(project_id));

alter table public.integration_connections
  drop constraint if exists integration_connections_status_check;

alter table public.integration_connections
  add constraint integration_connections_status_check
  check (status in ('pending','connected','expired','revoked','error'));