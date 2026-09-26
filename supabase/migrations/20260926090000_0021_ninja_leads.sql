create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  source text,
  stage text not null default 'new' check (stage in ('new','qualified','proposal','won','lost')),
  score integer not null default 0 check (score between 0 and 100),
  value_cents integer not null default 0 check (value_cents >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_project_stage_idx on public.leads(project_id, stage);
create index if not exists leads_project_created_idx on public.leads(project_id, created_at desc);

grant select, insert, update, delete on public.leads to authenticated;
grant all on public.leads to service_role;

alter table public.leads enable row level security;

drop policy if exists "leads read" on public.leads;
create policy "leads read" on public.leads for select to authenticated
  using (public.can_access_project(project_id));

drop policy if exists "leads insert" on public.leads;
create policy "leads insert" on public.leads for insert to authenticated
  with check (public.can_access_project(project_id));

drop policy if exists "leads update" on public.leads;
create policy "leads update" on public.leads for update to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "leads delete" on public.leads;
create policy "leads delete" on public.leads for delete to authenticated
  using (public.can_access_project(project_id));

create or replace function public.set_leads_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at
before update on public.leads
for each row execute function public.set_leads_updated_at();
