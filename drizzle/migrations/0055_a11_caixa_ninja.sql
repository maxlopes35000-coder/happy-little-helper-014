create table public.caixa_ninja (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workspace_id uuid,
  organization_id uuid,
  area text not null check (area in ('globo','banco','codigo','credencial','dinheiro')),
  peso text not null check (peso in ('leve','pesado','bloqueado')),
  status text not null default 'aguardando' check (status in ('auto_resolvido','aguardando','risco_assumido','enviado_lovable','descartado','falhou')),
  titulo text not null,
  explicacao text not null default '',
  sugestao text not null default '',
  acao text,
  alvo text,
  resultado text,
  ref text not null,
  selo text not null default 'OBSERVADO',
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  decidido_por uuid,
  unique (project_id, ref)
);
create index caixa_ninja_project on public.caixa_ninja (project_id, criado_em desc);
grant select on public.caixa_ninja to authenticated;
grant all on public.caixa_ninja to service_role;
alter table public.caixa_ninja enable row level security;
create policy caixa_ninja_owner_read on public.caixa_ninja for select to authenticated
  using (public.has_org_role(organization_id, array['Owner']::app_role[]));
create trigger caixa_ninja_scope before insert or update of project_id on public.caixa_ninja
  for each row execute function public.brain_fill_scope();

create table public.vigia_trava (
  id text primary key,
  expira_em timestamptz not null
);
grant all on public.vigia_trava to service_role;
alter table public.vigia_trava enable row level security;