-- =====================================================================
-- NINJA PROMAX · Central de Disparo de Campanhas
-- Projeto Supabase: piyqajwbrhewxisgkzgg
-- Dono único: tudo escopado por user_id = auth.uid().
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums
do $$ begin
  create type public.dispatch_channel as enum (
    'whatsapp',        -- WhatsApp Cloud API (template p/ contatos com opt-in)
    'telegram',        -- Bot API (canal/grupo em que o bot é admin)
    'email',           -- Resend
    'meta_ads',        -- Meta Marketing API (cria campanha pausada)
    'google_ads',      -- Google Ads API (cria campanha pausada)
    'whatsapp_group',  -- grupo de terceiros: link manual, sem automação
    'facebook_group'   -- grupo de terceiros: link manual, sem automação
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dispatch_status as enum (
    'queued', 'sending', 'sent', 'failed', 'manual', 'skipped'
  );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------- accounts
create table if not exists public.dispatch_accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel         public.dispatch_channel not null,
  label           text not null default 'default',
  config          jsonb not null default '{}'::jsonb,
  status          text not null default 'unconfigured'
                  check (status in ('unconfigured','ready','error')),
  last_error      text,
  last_checked_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, channel, label)
);

-- ------------------------------------------------------------ campaigns
create table if not exists public.dispatch_campaigns (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null check (length(btrim(name)) between 2 and 120),
  product_name  text,
  offer_url     text not null check (offer_url ~ '^https://'),
  message_body  text not null check (length(message_body) between 1 and 5000),
  image_url     text check (image_url is null or image_url ~ '^https://'),
  status        text not null default 'draft'
                check (status in ('draft','ready','running','paused','done')),
  daily_cap     integer not null default 200 check (daily_cap between 1 and 5000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- -------------------------------------------------------------- targets
create table if not exists public.dispatch_targets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  campaign_id  uuid not null references public.dispatch_campaigns(id) on delete cascade,
  channel      public.dispatch_channel not null,
  address      text not null check (length(address) between 3 and 320),
  display_name text,
  consent      boolean not null default false,
  vars         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  unique (campaign_id, channel, address)
);

-- --------------------------------------------------------------- queue
create table if not exists public.dispatch_messages (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users(id) on delete cascade,
  campaign_id         uuid not null references public.dispatch_campaigns(id) on delete cascade,
  target_id           uuid references public.dispatch_targets(id) on delete set null,
  channel             public.dispatch_channel not null,
  address             text not null,
  rendered_body       text not null,
  status              public.dispatch_status not null default 'queued',
  attempts            integer not null default 0,
  max_attempts        integer not null default 3,
  scheduled_for       timestamptz not null default now(),
  locked_at           timestamptz,
  sent_at             timestamptz,
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now()
);

create index if not exists dispatch_messages_queue_idx
  on public.dispatch_messages (user_id, scheduled_for)
  where status = 'queued';

create index if not exists dispatch_messages_campaign_idx
  on public.dispatch_messages (campaign_id, status);

-- --------------------------------------------------------------- events
create table if not exists public.dispatch_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  campaign_id uuid references public.dispatch_campaigns(id) on delete cascade,
  channel     public.dispatch_channel,
  kind        text not null,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ updated_at
create or replace function public.dispatch_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_dispatch_campaigns_touch on public.dispatch_campaigns;
create trigger trg_dispatch_campaigns_touch
  before update on public.dispatch_campaigns
  for each row execute function public.dispatch_touch_updated_at();

drop trigger if exists trg_dispatch_accounts_touch on public.dispatch_accounts;
create trigger trg_dispatch_accounts_touch
  before update on public.dispatch_accounts
  for each row execute function public.dispatch_touch_updated_at();

-- -------------------------------------------------------------- RLS
alter table public.dispatch_accounts  enable row level security;
alter table public.dispatch_campaigns enable row level security;
alter table public.dispatch_targets   enable row level security;
alter table public.dispatch_messages  enable row level security;
alter table public.dispatch_events    enable row level security;

do $$ begin
  -- accounts
  create policy "dispatch_accounts_owner" on public.dispatch_accounts
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  -- campaigns
  create policy "dispatch_campaigns_owner" on public.dispatch_campaigns
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  -- targets
  create policy "dispatch_targets_owner" on public.dispatch_targets
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  -- messages: cliente só lê; escrita é da Edge Function (service role)
  create policy "dispatch_messages_read" on public.dispatch_messages
    for select using (user_id = auth.uid());
  -- events
  create policy "dispatch_events_read" on public.dispatch_events
    for select using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

-- -------------------------------------------------- claim atômico da fila
-- A Edge Function chama com service_role. Um lote por vez, sem colisão.
create or replace function public.claim_dispatch_batch(
  p_user_id     uuid,
  p_limit       integer default 25,
  p_campaign_id uuid default null
)
returns setof public.dispatch_messages
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with picked as (
    select m.id
      from public.dispatch_messages m
     where m.user_id = p_user_id
       and m.status  = 'queued'
       and m.scheduled_for <= now()
       and (p_campaign_id is null or m.campaign_id = p_campaign_id)
     order by m.scheduled_for
     limit greatest(1, least(coalesce(p_limit, 25), 100))
     for update skip locked
  )
  update public.dispatch_messages m
     set status     = 'sending',
         locked_at  = now(),
         attempts   = m.attempts + 1
    from picked
   where m.id = picked.id
  returning m.*;
end $$;

revoke all on function public.claim_dispatch_batch(uuid, integer, uuid) from public;
revoke all on function public.claim_dispatch_batch(uuid, integer, uuid) from anon, authenticated;
grant execute on function public.claim_dispatch_batch(uuid, integer, uuid) to service_role;
