-- A8 Cérebro do Projeto: Ninja AI lê o repositório GitHub. Tudo escrito só pelo servidor; leitura só para Owner da organização.
create or replace function public.brain_fill_scope()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select p.workspace_id, p.organization_id into new.workspace_id, new.organization_id from public.projects p where p.id = new.project_id;
  if new.organization_id is null then raise exception 'project_not_found'; end if;
  return new;
end $$;

create table public.github_brain_connections (
  project_id uuid primary key references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  repository text not null check (repository ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  level smallint not null default 1 check (level in (1, 2)),
  status text not null default 'saved' check (status in ('saved', 'connected', 'failed', 'revoked')),
  default_branch text,
  expires_at timestamptz,
  last_test_at timestamptz,
  last_test jsonb not null default '{}'::jsonb,
  rate_limit integer,
  rate_remaining integer,
  rate_reset_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.github_brain_connections to authenticated;
grant all on public.github_brain_connections to service_role;
alter table public.github_brain_connections enable row level security;
create policy github_brain_connections_owner_read on public.github_brain_connections for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger github_brain_connections_scope before insert or update of project_id on public.github_brain_connections
  for each row execute function public.brain_fill_scope();

-- Token cifrado: nenhum acesso de usuário, só o servidor.
create table public.github_brain_secrets (
  project_id uuid primary key references public.github_brain_connections(project_id) on delete cascade,
  token_ciphertext text not null,
  updated_at timestamptz not null default now()
);
grant all on public.github_brain_secrets to service_role;
alter table public.github_brain_secrets enable row level security;

create table public.cerebro_indice (
  project_id uuid primary key references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  status text not null default 'idle' check (status in ('idle', 'running', 'ok', 'partial', 'error')),
  last_commit_sha text,
  tree_etag text,
  files_total integer not null default 0,
  files_indexed integer not null default 0,
  files_pending integer not null default 0,
  chunks integer not null default 0,
  last_run_files integer not null default 0,
  last_run_deleted integer not null default 0,
  ignored jsonb not null default '[]'::jsonb,
  suspicious jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  indexed_at timestamptz,
  error text,
  updated_at timestamptz not null default now()
);
grant select on public.cerebro_indice to authenticated;
grant all on public.cerebro_indice to service_role;
alter table public.cerebro_indice enable row level security;
create policy cerebro_indice_owner_read on public.cerebro_indice for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger cerebro_indice_scope before insert or update of project_id on public.cerebro_indice
  for each row execute function public.brain_fill_scope();

create table public.cerebro_trechos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  path text not null,
  file_sha text not null,
  chunk_no integer not null,
  line_start integer not null,
  line_end integer not null,
  content text not null,
  tsv tsvector generated always as (
    setweight(to_tsvector('simple', regexp_replace(path, '[/._-]', ' ', 'g')), 'A') ||
    to_tsvector('portuguese', content) || to_tsvector('simple', content)
  ) stored,
  updated_at timestamptz not null default now(),
  unique (project_id, path, chunk_no)
);
create index cerebro_trechos_tsv on public.cerebro_trechos using gin (tsv);
create index cerebro_trechos_path on public.cerebro_trechos (project_id, path);
grant select on public.cerebro_trechos to authenticated;
grant all on public.cerebro_trechos to service_role;
alter table public.cerebro_trechos enable row level security;
create policy cerebro_trechos_owner_read on public.cerebro_trechos for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger cerebro_trechos_scope before insert or update of project_id on public.cerebro_trechos
  for each row execute function public.brain_fill_scope();

create table public.ia_ferramentas_log (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  user_id uuid,
  tool text not null,
  input_summary text not null default '',
  result text not null default '',
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index ia_ferramentas_log_project on public.ia_ferramentas_log (project_id, created_at desc);
grant select on public.ia_ferramentas_log to authenticated;
grant all on public.ia_ferramentas_log to service_role;
alter table public.ia_ferramentas_log enable row level security;
create policy ia_ferramentas_log_owner_read on public.ia_ferramentas_log for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger ia_ferramentas_log_scope before insert or update of project_id on public.ia_ferramentas_log
  for each row execute function public.brain_fill_scope();

-- Busca por texto completo (privada, sem embeddings). Roda como quem chama: RLS decide.
create or replace function public.cerebro_buscar(_project uuid, _q text, _limit integer default 8)
returns table (path text, line_start integer, line_end integer, content text, rank real)
language sql stable security invoker set search_path = public as $$
  with q as (
    select websearch_to_tsquery('portuguese', _q) || websearch_to_tsquery('simple', _q) as tq
  )
  select t.path, t.line_start, t.line_end, t.content, ts_rank(t.tsv, q.tq) as rank
  from public.cerebro_trechos t, q
  where t.project_id = _project and t.tsv @@ q.tq
  order by rank desc, t.path
  limit least(greatest(coalesce(_limit, 8), 1), 20)
$$;
grant execute on function public.cerebro_buscar(uuid, text, integer) to authenticated, service_role;