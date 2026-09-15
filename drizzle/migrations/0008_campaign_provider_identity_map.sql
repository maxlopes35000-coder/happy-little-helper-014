-- Explicit mapping between Ninja's local campaign UUID and the native
-- campaign identifier returned by an official advertising provider.
-- This prevents provider IDs from ever being treated as public.campaigns.id.
create table if not exists public.campaign_provider_identities (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  channel text not null check (channel in ('meta', 'google')),
  provider_campaign_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, channel, provider_campaign_id),
  unique (project_id, campaign_id, channel)
);

create index if not exists campaign_provider_identities_campaign_idx
  on public.campaign_provider_identities (project_id, campaign_id);

create index if not exists campaign_provider_identities_provider_idx
  on public.campaign_provider_identities (project_id, channel, provider_campaign_id);

alter table public.campaign_provider_identities enable row level security;

drop policy if exists "campaign_provider_identities_project_access" on public.campaign_provider_identities;
create policy "campaign_provider_identities_project_access"
on public.campaign_provider_identities
for all
using (project_id in (select id from public.projects where owner_id = auth.uid()))
with check (project_id in (select id from public.projects where owner_id = auth.uid()));

grant select, insert, update, delete on public.campaign_provider_identities to authenticated;

comment on table public.campaign_provider_identities is
  'Auditable mapping from a Ninja local campaign UUID to its native Meta or Google Ads campaign ID.';
