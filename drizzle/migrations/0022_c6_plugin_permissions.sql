create table if not exists public.plugin_permissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  plugin_id text not null,
  permissions text[] not null default '{}',
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, plugin_id)
);
create index if not exists plugin_permissions_project_idx on public.plugin_permissions(project_id);
create index if not exists plugin_permissions_plugin_idx on public.plugin_permissions(plugin_id);
alter table public.plugin_permissions enable row level security;
create policy "plugin_permissions_select_member" on public.plugin_permissions for select to authenticated using (exists (select 1 from public.organization_members m where m.organization_id=plugin_permissions.organization_id and m.user_id=auth.uid()));
create policy "plugin_permissions_insert_manager" on public.plugin_permissions for insert to authenticated with check (exists (select 1 from public.organization_members m where m.organization_id=plugin_permissions.organization_id and m.user_id=auth.uid() and m.role in ('Owner','Admin','Manager')));
create policy "plugin_permissions_update_manager" on public.plugin_permissions for update to authenticated using (exists (select 1 from public.organization_members m where m.organization_id=plugin_permissions.organization_id and m.user_id=auth.uid() and m.role in ('Owner','Admin','Manager'))) with check (exists (select 1 from public.organization_members m where m.organization_id=plugin_permissions.organization_id and m.user_id=auth.uid() and m.role in ('Owner','Admin','Manager')));
