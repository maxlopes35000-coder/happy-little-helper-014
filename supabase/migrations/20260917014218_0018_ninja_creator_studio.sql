-- NINJA PROMAX Stage 9 — Creator Studio persistence
-- Applied to the connected Supabase project before this repository artifact was recorded.
-- Keep this migration as the source-of-truth artifact; do not re-run manually against an already migrated database.

create table if not exists public.creator_projects (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  status text not null default 'draft' check (status in ('draft','ready','archived')),
  format text not null default '9:16 Reels',
  preset text not null default 'Cinematográfico',
  hook text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.creator_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  creator_project_id uuid references public.creator_projects(id) on delete cascade,
  name text not null,
  asset_type text not null check (asset_type in ('image','video','audio')),
  storage_path text,
  source text not null default 'upload',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.creator_renders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  creator_project_id uuid references public.creator_projects(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','queued','processing','completed','failed')),
  provider text,
  output_url text,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists creator_projects_project_id_idx on public.creator_projects(project_id);
create index if not exists creator_assets_project_id_idx on public.creator_assets(project_id);
create index if not exists creator_assets_creator_project_id_idx on public.creator_assets(creator_project_id);
create index if not exists creator_renders_project_id_idx on public.creator_renders(project_id);
create index if not exists creator_renders_creator_project_id_idx on public.creator_renders(creator_project_id);

alter table public.creator_projects enable row level security;
alter table public.creator_assets enable row level security;
alter table public.creator_renders enable row level security;

create policy "creator_projects_members_can_access"
  on public.creator_projects for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create policy "creator_assets_members_can_access"
  on public.creator_assets for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

create policy "creator_renders_members_can_access"
  on public.creator_renders for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
