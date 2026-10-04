create table if not exists public.market_radar_settings (
  project_id uuid primary key references public.projects(id) on delete cascade,
  organization_id uuid not null,
  saturation_healthy_min integer not null default 20 check (saturation_healthy_min >= 1),
  saturation_healthy_max integer not null default 60 check (saturation_healthy_max >= saturation_healthy_min),
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.market_radar_offers add column if not exists active_distinct_ads integer;
alter table public.market_radar_offers add column if not exists saturation_label text;
alter table public.market_radar_offers add column if not exists destination_fingerprint text;
alter table public.market_radar_offers add column if not exists structured_analysis jsonb not null default '{}'::jsonb;

create index if not exists market_radar_offers_saturation_idx on public.market_radar_offers(project_id, saturation_label);

alter table public.market_radar_settings enable row level security;
drop policy if exists market_radar_settings_member_read on public.market_radar_settings;
create policy market_radar_settings_member_read on public.market_radar_settings for select to authenticated
  using (exists (select 1 from public.organization_members om where om.organization_id = market_radar_settings.organization_id and om.user_id = auth.uid()));
drop policy if exists market_radar_settings_member_update on public.market_radar_settings;
create policy market_radar_settings_member_update on public.market_radar_settings for update to authenticated
  using (exists (select 1 from public.organization_members om where om.organization_id = market_radar_settings.organization_id and om.user_id = auth.uid()))
  with check (exists (select 1 from public.organization_members om where om.organization_id = market_radar_settings.organization_id and om.user_id = auth.uid()));
grant select, update on public.market_radar_settings to authenticated;

drop policy if exists market_radar_settings_member_insert on public.market_radar_settings;
create policy market_radar_settings_member_insert on public.market_radar_settings for insert to authenticated
  with check (exists (select 1 from public.organization_members om where om.organization_id = market_radar_settings.organization_id and om.user_id = auth.uid()));
