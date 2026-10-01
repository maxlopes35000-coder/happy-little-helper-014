-- NINJA PROMAX — B3.3 central de contas/OAuth/scopes
-- Secrets are encrypted at rest by the server-side integration service.
create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  provider_id text not null,
  provider_account_id text not null,
  account_name text,
  status text not null default 'connected' check (status in ('pending','connected','expired','revoked','error')),
  scopes text[] not null default '{}',
  token_type text not null default 'Bearer',
  access_token_ciphertext text not null,
  refresh_token_ciphertext text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  last_error text,
  last_verified_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, provider_id, provider_account_id)
);

create index if not exists integration_connections_project_provider_idx
  on public.integration_connections(project_id, provider_id, status);

create table if not exists public.integration_oauth_states (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null,
  state_hash text not null unique,
  code_verifier_ciphertext text,
  requested_scopes text[] not null default '{}',
  redirect_uri text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists integration_oauth_states_expiry_idx
  on public.integration_oauth_states(expires_at);

alter table public.integration_connections enable row level security;
alter table public.integration_oauth_states enable row level security;

grant all on public.integration_connections to service_role;
grant all on public.integration_oauth_states to service_role;

create policy "integration connections project members read"
on public.integration_connections for select to authenticated
using (public.can_access_project(project_id));

create policy "integration connections project managers write"
on public.integration_connections for all to authenticated
using (
  exists (
    select 1
    from public.projects p
    where p.id = integration_connections.project_id
      and public.has_org_role(p.organization_id, array['Owner','Admin','Manager']::public.app_role[])
  )
)
with check (
  exists (
    select 1
    from public.projects p
    where p.id = integration_connections.project_id
      and public.has_org_role(p.organization_id, array['Owner','Admin','Manager']::public.app_role[])
  )
);

-- OAuth state is intentionally service-role only: it contains encrypted transient verifier material.
