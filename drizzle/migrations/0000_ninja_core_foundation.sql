-- ENUMS
create type public.app_role as enum ('Owner','Admin','Manager','Analyst','Operator','Viewer');
create type public.data_kind as enum ('OBSERVED','ESTIMATE','DEMO');

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- TENANCY
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'Viewer',
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.organizations, public.organization_members, public.workspaces, public.projects to authenticated;
grant all on public.organizations, public.organization_members, public.workspaces, public.projects to service_role;

-- HELPERS
create or replace function public.is_org_member(_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m where m.organization_id = _org and m.user_id = auth.uid());
$$;

create or replace function public.has_org_role(_org uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m where m.organization_id = _org and m.user_id = auth.uid() and m.role = any(_roles));
$$;

create or replace function public.can_access_project(_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid()
  );
$$;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.workspaces enable row level security;
alter table public.projects enable row level security;

create policy "org member read" on public.organizations for select to authenticated using (public.is_org_member(id));
create policy "org owner insert" on public.organizations for insert to authenticated with check (owner_id = auth.uid());
create policy "org admin update" on public.organizations for update to authenticated using (public.has_org_role(id, array['Owner','Admin']::public.app_role[]));
create policy "org owner delete" on public.organizations for delete to authenticated using (owner_id = auth.uid());

create policy "members read" on public.organization_members for select to authenticated using (public.is_org_member(organization_id));
create policy "members manage" on public.organization_members for all to authenticated
  using (public.has_org_role(organization_id, array['Owner','Admin']::public.app_role[]))
  with check (public.has_org_role(organization_id, array['Owner','Admin']::public.app_role[]));

create policy "ws read" on public.workspaces for select to authenticated using (public.is_org_member(organization_id));
create policy "ws manage" on public.workspaces for all to authenticated
  using (public.has_org_role(organization_id, array['Owner','Admin','Manager']::public.app_role[]))
  with check (public.has_org_role(organization_id, array['Owner','Admin','Manager']::public.app_role[]));

create policy "project read" on public.projects for select to authenticated using (public.is_org_member(organization_id));
create policy "project manage" on public.projects for all to authenticated
  using (public.has_org_role(organization_id, array['Owner','Admin','Manager']::public.app_role[]))
  with check (public.has_org_role(organization_id, array['Owner','Admin','Manager']::public.app_role[]));

-- SIGNUP BOOTSTRAP
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_ws uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));

  insert into public.organizations (name, owner_id)
  values (coalesce(new.raw_user_meta_data->>'organization_name','Minha Organização'), new.id)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role) values (v_org, new.id, 'Owner');

  insert into public.workspaces (organization_id, name) values (v_org, 'Command Workspace') returning id into v_ws;
  insert into public.projects (workspace_id, organization_id, name) values (v_ws, v_org, 'NINJA PROMAX');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
