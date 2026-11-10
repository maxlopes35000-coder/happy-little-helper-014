-- A9 Saúde da plataforma: auditoria interna do banco + eventos de infraestrutura. Tudo escrito só pelo servidor; leitura só para Owner.
create or replace function public.infra_auditar_banco_catalogo()
returns jsonb language sql stable security definer set search_path = public, pg_catalog as $$
  select jsonb_build_object(
    'sem_rls', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p') and not c.relrowsecurity), '[]'::jsonb),
    'rls_sem_politica', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p') and c.relrowsecurity
          and not exists (select 1 from pg_policy p where p.polrelid = c.oid)), '[]'::jsonb),
    'sem_workspace', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p')
          and not exists (select 1 from information_schema.columns col where col.table_schema = 'public' and col.table_name = c.relname
                          and col.column_name in ('workspace_id','project_id','organization_id'))), '[]'::jsonb),
    'definer_sem_search_path', coalesce((select jsonb_agg(p.proname order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.prosecdef
          and not exists (select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) cfg where cfg like 'search_path=%')), '[]'::jsonb),
    'buckets_publicos', coalesce((select jsonb_agg(b.id order by b.id) from storage.buckets b where b.public), '[]'::jsonb),
    'total_tabelas', (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r','p')),
    'lido_em', now()
  );
$$;
revoke all on function public.infra_auditar_banco_catalogo() from public, anon, authenticated;
grant execute on function public.infra_auditar_banco_catalogo() to service_role;

create table public.infra_estado (
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  provedor text not null check (provedor ~ '^[a-z_]{2,30}$'),
  assinatura text not null,
  estado jsonb not null default '{}'::jsonb,
  selo text not null default 'OBSERVADO' check (selo in ('OBSERVADO','MANUAL','AGUARDANDO CONEXÃO','INDISPONÍVEL','DESATUALIZADO')),
  verificado_em timestamptz not null default now(),
  primary key (project_id, provedor)
);
grant select on public.infra_estado to authenticated;
grant all on public.infra_estado to service_role;
alter table public.infra_estado enable row level security;
create policy infra_estado_owner_read on public.infra_estado for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger infra_estado_scope before insert or update of project_id on public.infra_estado
  for each row execute function public.brain_fill_scope();

create table public.infra_eventos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  provedor text not null,
  tipo text not null check (tipo in ('deploy_ok','deploy_falhou','site_fora','site_voltou','erro_novo','uso_alto','chave_expirando','banco_atencao','banco_ok')),
  severidade text not null default 'atencao' check (severidade in ('info','atencao','critico')),
  titulo text not null,
  resumo_redigido text not null default '',
  ref_externa text not null,
  selo text not null default 'OBSERVADO',
  ocorrido_em timestamptz not null default now(),
  coletado_em timestamptz not null default now(),
  mostrado_em timestamptz,
  lido_em timestamptz,
  silenciado_em timestamptz,
  unique (project_id, provedor, tipo, ref_externa)
);
create index infra_eventos_project on public.infra_eventos (project_id, ocorrido_em desc);
grant select on public.infra_eventos to authenticated;
grant all on public.infra_eventos to service_role;
alter table public.infra_eventos enable row level security;
create policy infra_eventos_owner_read on public.infra_eventos for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger infra_eventos_scope before insert or update of project_id on public.infra_eventos
  for each row execute function public.brain_fill_scope();