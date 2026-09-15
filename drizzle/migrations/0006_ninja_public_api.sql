-- NINJA PUBLIC API 1.0
-- Server-to-server credentials are stored as SHA-256 digests; raw keys are never persisted.

create table if not exists public.ninja_api_keys (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}'::text[],
  expires_at timestamptz,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists ninja_api_keys_project_idx on public.ninja_api_keys(project_id);
create index if not exists ninja_api_keys_active_idx on public.ninja_api_keys(key_hash) where revoked_at is null;

grant select, insert, update, delete on public.ninja_api_keys to authenticated;
grant all on public.ninja_api_keys to service_role;

alter table public.ninja_api_keys enable row level security;
create policy "ninja_api_keys_access"
on public.ninja_api_keys for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create table if not exists public.ninja_api_idempotency (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  idempotency_key text not null,
  request_hash text not null,
  response_status integer not null,
  response_body jsonb not null,
  created_at timestamptz not null default now(),
  unique (project_id, idempotency_key)
);

create index if not exists ninja_api_idempotency_created_idx on public.ninja_api_idempotency(created_at);

grant select, insert, update, delete on public.ninja_api_idempotency to authenticated;
grant all on public.ninja_api_idempotency to service_role;

alter table public.ninja_api_idempotency enable row level security;
create policy "ninja_api_idempotency_access"
on public.ninja_api_idempotency for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

comment on table public.ninja_api_keys is 'Hashed NINJA V1 server-to-server API credentials with project-scoped permissions.';
comment on table public.ninja_api_idempotency is 'Replay-safe request storage for NINJA V1 mutating endpoints.';
