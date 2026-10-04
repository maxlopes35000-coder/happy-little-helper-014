-- NINJA PROMAX — C2 Publicação gratuita / fila orgânica
-- Tokens OAuth NÃO são duplicados nesta tabela. Eles permanecem no vault central
-- integration_connections, com access_token_ciphertext/refresh_token_ciphertext.
do $$ begin
  create type public.status_publicacao as enum ('aguardando','processando','sucesso','erro');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.via_google as enum ('search_seo','merchant_shopping','youtube_video','maps_local');
exception when duplicate_object then null; end $$;

create table if not exists public.fila_publicacao_organica (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  via_utilizada public.via_google not null,
  conta_conectada_id uuid references public.integration_connections(id) on delete set null,
  payload_dados jsonb not null,
  agendado_para timestamptz not null,
  status_atual public.status_publicacao not null default 'aguardando',
  tentativas integer not null default 0 check (tentativas >= 0),
  log_erro text,
  google_resource_id varchar(500),
  criado_por uuid not null references auth.users(id) on delete restrict,
  ultima_atualizacao timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_fila_processamento
  on public.fila_publicacao_organica(status_atual, agendado_para);
create index if not exists idx_fila_workspace
  on public.fila_publicacao_organica(workspace_id, via_utilizada, created_at desc);

alter table public.fila_publicacao_organica enable row level security;
grant all on public.fila_publicacao_organica to service_role;

create policy "organic publication project members read"
on public.fila_publicacao_organica for select to authenticated
using (public.can_access_project(project_id));

create policy "organic publication project members insert"
on public.fila_publicacao_organica for insert to authenticated
with check (public.can_access_project(project_id) and criado_por = auth.uid());

create policy "organic publication project managers update"
on public.fila_publicacao_organica for update to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));
