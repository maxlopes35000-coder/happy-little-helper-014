-- C12 Infrastructure & Performance
create table if not exists public.ninja_action_idempotency (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  action_type text not null,
  idempotency_key text not null,
  request_hash text not null,
  state text not null default 'processing' check (state in ('processing','completed','failed')),
  resource_id uuid,
  response_status integer,
  response_body jsonb,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(project_id, action_type, idempotency_key)
);
create table if not exists public.ninja_job_queue (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  job_type text not null,
  provider_id text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','dead')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts > 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  idempotency_key text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(project_id, job_type, idempotency_key)
);
create table if not exists public.ninja_job_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.ninja_job_queue(id) on delete cascade,
  attempt_no integer not null,
  provider_id text,
  outcome text not null check (outcome in ('success','retry','failed','rate_limited')),
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique(job_id, attempt_no)
);
create table if not exists public.ninja_provider_rate_limits (
  provider_id text primary key,
  window_seconds integer not null default 60 check (window_seconds > 0),
  max_requests integer not null default 60 check (max_requests > 0),
  used_requests integer not null default 0 check (used_requests >= 0),
  window_started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ninja_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null,
  event_id text not null,
  signature_verified boolean not null default false,
  signature_scheme text,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_status text not null default 'received' check (processing_status in ('received','queued','processed','failed','rejected')),
  attempts integer not null default 0,
  last_error text,
  unique(provider_id, event_id)
);
create table if not exists public.ninja_retention_policies (
  id uuid primary key default gen_random_uuid(),
  resource_key text not null unique,
  retention_days integer not null check (retention_days >= 1),
  enabled boolean not null default true,
  description text not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.ninja_cleanup_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null check (status in ('running','completed','failed')),
  deleted_by_resource jsonb not null default '{}'::jsonb,
  error_message text
);
create table if not exists public.ninja_api_endpoint_registry (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  method text not null,
  path text not null,
  resource text not null,
  status text not null default 'live' check (status in ('live','deprecated','internal')),
  description text not null,
  created_at timestamptz not null default now(),
  unique(version, method, path)
);
insert into public.ninja_retention_policies(resource_key,retention_days,enabled,description) values
('api_idempotency',30,true,'Respostas de idempotência de APIs mutáveis'),
('api_audit',180,true,'Auditoria de chamadas da NINJA API'),
('webhook_events',180,true,'Eventos de webhook recebidos e seus resultados'),
('job_attempts',90,true,'Tentativas operacionais de filas'),
('cleanup_runs',365,true,'Histórico das rotinas de limpeza')
on conflict(resource_key) do nothing;
insert into public.ninja_api_endpoint_registry(version,method,path,resource,description) values
('v1','POST','/api/v1/events','events','Ingestão de eventos observados'),
('v1','GET','/api/v1/metrics','metrics','Leitura de métricas observadas'),
('v1','GET','/api/v1/orders','orders','Leitura de pedidos'),
('v1','GET','/api/v1/campaigns','campaigns','Leitura de campanhas'),
('v1','GET','/api/v1/attribution','attribution','Leitura de atribuição')
on conflict(version,method,path) do update set description=excluded.description;
create index if not exists ninja_job_queue_ready_idx on public.ninja_job_queue(status, available_at, created_at);
create index if not exists ninja_job_queue_project_idx on public.ninja_job_queue(project_id, status, created_at desc);
create index if not exists ninja_job_attempts_job_idx on public.ninja_job_attempts(job_id, attempt_no desc);
create index if not exists ninja_webhook_events_received_idx on public.ninja_webhook_events(provider_id, received_at desc);
create index if not exists ninja_webhook_events_status_idx on public.ninja_webhook_events(processing_status, received_at);
create index if not exists ninja_cleanup_runs_started_idx on public.ninja_cleanup_runs(started_at desc);
create index if not exists ninja_action_idempotency_created_idx on public.ninja_action_idempotency(project_id, created_at desc);
create index if not exists campaigns_project_status_created_idx on public.campaigns(project_id,status,created_at desc);
create index if not exists campaigns_project_created_idx on public.campaigns(project_id,created_at desc);
create index if not exists orders_project_status_created_idx on public.orders(project_id,status,created_at desc);
create index if not exists orders_project_created_idx on public.orders(project_id,created_at desc);
create index if not exists tracking_events_project_created_idx on public.tracking_events(project_id,created_at desc);
create index if not exists daily_metrics_project_date_idx on public.daily_metrics(project_id,metric_date desc);
create index if not exists integration_connections_project_status_idx on public.integration_connections(project_id,status,updated_at desc);
create index if not exists fila_publicacao_organica_ready_idx on public.fila_publicacao_organica(status_atual,agendado_para,created_at);
create index if not exists fila_publicacao_organica_project_created_idx on public.fila_publicacao_organica(project_id,created_at desc);
alter table public.ninja_action_idempotency enable row level security;
alter table public.ninja_job_queue enable row level security;
alter table public.ninja_job_attempts enable row level security;
alter table public.ninja_provider_rate_limits enable row level security;
alter table public.ninja_webhook_events enable row level security;
alter table public.ninja_retention_policies enable row level security;
alter table public.ninja_cleanup_runs enable row level security;
alter table public.ninja_api_endpoint_registry enable row level security;
create policy c12_action_idempotency_select on public.ninja_action_idempotency for select to authenticated using (public.can_access_project(project_id));
create policy c12_job_queue_select on public.ninja_job_queue for select to authenticated using (project_id is null or public.can_access_project(project_id));
create policy c12_job_attempts_select on public.ninja_job_attempts for select to authenticated using (exists (select 1 from public.ninja_job_queue q where q.id=job_id and (q.project_id is null or public.can_access_project(q.project_id))));
create policy c12_webhook_select on public.ninja_webhook_events for select to authenticated using (exists (select 1 from public.integration_connections c where c.provider_id=ninja_webhook_events.provider_id and public.can_access_project(c.project_id)));
create policy c12_retention_select on public.ninja_retention_policies for select to authenticated using (true);
create policy c12_cleanup_select on public.ninja_cleanup_runs for select to authenticated using (true);
create policy c12_api_registry_select on public.ninja_api_endpoint_registry for select to authenticated using (true);
revoke insert, update, delete on public.ninja_action_idempotency, public.ninja_job_queue, public.ninja_job_attempts, public.ninja_provider_rate_limits, public.ninja_webhook_events, public.ninja_retention_policies, public.ninja_cleanup_runs, public.ninja_api_endpoint_registry from authenticated;
create or replace function public.claim_ninja_job(p_worker text, p_limit integer default 10)
returns setof public.ninja_job_queue language plpgsql security definer set search_path = public as $$
begin
  return query with picked as (
    select id from public.ninja_job_queue where status='queued' and available_at <= now()
    order by available_at, created_at for update skip locked limit greatest(1,least(p_limit,100))
  )
  update public.ninja_job_queue q set status='processing', locked_at=now(), locked_by=p_worker, updated_at=now(), attempts=q.attempts+1
  from picked where q.id=picked.id returning q.*;
end; $$;
revoke all on function public.claim_ninja_job(text,integer) from public;
grant execute on function public.claim_ninja_job(text,integer) to service_role;
create or replace function public.try_consume_ninja_provider_token(p_provider_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v public.ninja_provider_rate_limits;
begin
  insert into public.ninja_provider_rate_limits(provider_id) values (p_provider_id) on conflict(provider_id) do nothing;
  select * into v from public.ninja_provider_rate_limits where provider_id=p_provider_id for update;
  if v.window_started_at + make_interval(secs => v.window_seconds) <= now() then
    update public.ninja_provider_rate_limits set used_requests=1,window_started_at=now(),updated_at=now() where provider_id=p_provider_id; return true;
  end if;
  if v.used_requests >= v.max_requests then return false; end if;
  update public.ninja_provider_rate_limits set used_requests=used_requests+1,updated_at=now() where provider_id=p_provider_id; return true;
end; $$;
revoke all on function public.try_consume_ninja_provider_token(text) from public;
grant execute on function public.try_consume_ninja_provider_token(text) to service_role;
create or replace function public.requeue_ninja_job(p_job_id uuid,p_error text,p_retry boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_attempt integer;
begin
  select attempts into v_attempt from public.ninja_job_queue where id=p_job_id for update;
  if not found then return; end if;
  if p_retry and v_attempt < (select max_attempts from public.ninja_job_queue where id=p_job_id) then
    update public.ninja_job_queue set status='queued',available_at=now()+make_interval(secs=>least(21600,30*power(2,greatest(0,v_attempt-1)))),locked_at=null,locked_by=null,last_error=left(p_error,1000),updated_at=now() where id=p_job_id;
  else
    update public.ninja_job_queue set status='dead',locked_at=null,locked_by=null,last_error=left(p_error,1000),updated_at=now() where id=p_job_id;
  end if;
end; $$;
revoke all on function public.requeue_ninja_job(uuid,text,boolean) from public;
grant execute on function public.requeue_ninja_job(uuid,text,boolean) to service_role;
