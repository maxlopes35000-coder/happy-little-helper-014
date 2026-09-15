-- NINJA PUBLIC API audit trail
create table if not exists public.ninja_api_audit (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  api_key_id uuid not null references public.ninja_api_keys(id) on delete cascade,
  request_id text not null,
  method text not null,
  resource text not null,
  response_status integer not null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists ninja_api_audit_project_time_idx on public.ninja_api_audit(project_id, occurred_at desc);
create index if not exists ninja_api_audit_key_time_idx on public.ninja_api_audit(api_key_id, occurred_at desc);
grant select, insert on public.ninja_api_audit to authenticated;
grant all on public.ninja_api_audit to service_role;
alter table public.ninja_api_audit enable row level security;
create policy "ninja_api_audit_access" on public.ninja_api_audit for select to authenticated
using (public.can_access_project(project_id));
create policy "ninja_api_audit_insert" on public.ninja_api_audit for insert to authenticated
with check (public.can_access_project(project_id));
comment on table public.ninja_api_audit is 'Immutable operational audit trail for NINJA V1 API requests.';
