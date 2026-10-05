create table if not exists public.ninja_cache (
  id uuid primary key default gen_random_uuid(),
  scope_key text not null,
  namespace text not null,
  cache_key text not null,
  value jsonb not null,
  expires_at timestamptz not null,
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(scope_key,namespace,cache_key)
);
create table if not exists public.ninja_host_domains (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  hostname text not null unique,
  kind text not null check(kind in ('subdomain','custom')),
  status text not null default 'pending' check(status in ('pending','active','disabled','failed')),
  verification_status text not null default 'pending' check(verification_status in ('pending','verified','failed')),
  ssl_status text not null default 'pending' check(ssl_status in ('pending','active','failed')),
  cdn_status text not null default 'pending' check(cdn_status in ('pending','active','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ninja_cache_expiry_idx on public.ninja_cache(expires_at);
create index if not exists ninja_cache_scope_namespace_idx on public.ninja_cache(scope_key,namespace,updated_at desc);
create index if not exists ninja_host_domains_project_status_idx on public.ninja_host_domains(project_id,status,updated_at desc);
alter table public.ninja_cache enable row level security;
alter table public.ninja_host_domains enable row level security;
create policy c12_cache_select on public.ninja_cache for select to authenticated using (scope_key='global' or public.can_access_project(scope_key::uuid));
create policy c12_host_domains_select on public.ninja_host_domains for select to authenticated using (public.can_access_project(project_id));
revoke insert,update,delete on public.ninja_cache,public.ninja_host_domains from authenticated;