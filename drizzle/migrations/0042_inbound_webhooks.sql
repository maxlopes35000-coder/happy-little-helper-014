-- Inbound webhooks (generic, Kiwify, Hotmart): endpoints and events are written only by the server
-- after it verified the caller (endpoints) or the provider signature (events). Users can only read.
create table public.inbound_webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null check (provider in ('generic','kiwify','hotmart')),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  active boolean not null default true,
  secret_hint text,
  created_by uuid,
  created_at timestamptz not null default now(),
  last_event_at timestamptz,
  disabled_at timestamptz
);
grant select on public.inbound_webhook_endpoints to authenticated;
grant all on public.inbound_webhook_endpoints to service_role;
alter table public.inbound_webhook_endpoints enable row level security;
create policy inbound_webhook_endpoints_read on public.inbound_webhook_endpoints
  for select to authenticated using (public.can_access_project(project_id));
create index inbound_webhook_endpoints_project_idx on public.inbound_webhook_endpoints(project_id, created_at desc);

-- Secrets used to check signatures. Server only: no grant to anon/authenticated, RLS on with no policy.
create table public.inbound_webhook_secrets (
  endpoint_id uuid primary key references public.inbound_webhook_endpoints(id) on delete cascade,
  secret text not null check (char_length(secret) between 8 and 500),
  created_at timestamptz not null default now()
);
grant all on public.inbound_webhook_secrets to service_role;
alter table public.inbound_webhook_secrets enable row level security;

create table public.inbound_webhook_events (
  id uuid primary key default gen_random_uuid(),
  endpoint_id uuid not null references public.inbound_webhook_endpoints(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null,
  event_key text not null check (char_length(event_key) between 1 and 300),
  event_type text,
  is_test boolean not null default false,
  signed boolean not null default false,
  summary jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  unique (endpoint_id, event_key)
);
grant select on public.inbound_webhook_events to authenticated;
grant all on public.inbound_webhook_events to service_role;
alter table public.inbound_webhook_events enable row level security;
create policy inbound_webhook_events_read on public.inbound_webhook_events
  for select to authenticated using (public.can_access_project(project_id));
create index inbound_webhook_events_endpoint_idx on public.inbound_webhook_events(endpoint_id, received_at desc);
create index inbound_webhook_events_project_idx on public.inbound_webhook_events(project_id, received_at desc);

-- project_id of an event always comes from its endpoint.
create or replace function public.inbound_webhook_events_fill()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select e.project_id, e.provider into new.project_id, new.provider
  from public.inbound_webhook_endpoints e where e.id = new.endpoint_id;
  if new.project_id is null then raise exception 'endpoint_not_found'; end if;
  new.received_at := now();
  return new;
end $$;
create trigger inbound_webhook_events_fill before insert on public.inbound_webhook_events
  for each row execute function public.inbound_webhook_events_fill();