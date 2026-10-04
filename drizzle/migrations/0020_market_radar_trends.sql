create table if not exists public.market_radar_offers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null,
  offer_key text not null,
  offer_name text not null,
  offer_type text not null check (offer_type in ('infoproduto','fisico','desconhecido')),
  country_code text,
  source text not null,
  source_url text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  trend text not null default 'ESTÁVEL' check (trend in ('EM ALTA','ESTÁVEL','EM BAIXA')),
  trend_score numeric(8,4),
  trend_basis text not null default 'SEM_BASE_TEMPORAL',
  analysis_summary text,
  recommendation jsonb not null default '{}'::jsonb,
  saturation_index numeric(8,4),
  saturation_status text not null default 'AGUARDANDO_C4',
  created_by uuid,
  updated_at timestamptz not null default now(),
  unique(project_id, offer_key)
);

create table if not exists public.market_radar_observations (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.market_radar_offers(id) on delete cascade,
  source text not null,
  source_url text,
  observed_at timestamptz not null default now(),
  ad_delivery_start_at timestamptz,
  ad_age_days numeric(10,2),
  demand_value numeric(18,4),
  demand_unit text,
  demand_direction numeric(12,6),
  evidence_status text not null check (evidence_status in ('OBSERVADO','ESTIMADO','DEMONSTRAÇÃO')),
  raw_evidence jsonb not null default '{}'::jsonb
);

create index if not exists market_radar_offers_org_idx on public.market_radar_offers(organization_id, last_seen_at desc);
create index if not exists market_radar_offers_trend_idx on public.market_radar_offers(project_id, trend);
create index if not exists market_radar_observations_offer_idx on public.market_radar_observations(offer_id, observed_at desc);

alter table public.market_radar_offers enable row level security;
alter table public.market_radar_observations enable row level security;

drop policy if exists market_radar_offers_member_read on public.market_radar_offers;
create policy market_radar_offers_member_read on public.market_radar_offers for select to authenticated
  using (exists (select 1 from public.organization_members om where om.organization_id = market_radar_offers.organization_id and om.user_id = auth.uid()));

drop policy if exists market_radar_observations_member_read on public.market_radar_observations;
create policy market_radar_observations_member_read on public.market_radar_observations for select to authenticated
  using (exists (
    select 1 from public.market_radar_offers o
    join public.organization_members om on om.organization_id = o.organization_id
    where o.id = market_radar_observations.offer_id and om.user_id = auth.uid()
  ));

grant select on public.market_radar_offers to authenticated;
grant select on public.market_radar_observations to authenticated;
