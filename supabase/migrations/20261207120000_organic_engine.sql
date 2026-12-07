-- =====================================================================
-- NINJA PROMAX · Motor Orgânico (tráfego sem mídia paga)
-- Projeto: piyqajwbrhewxisgkzgg
-- Escopo por dono: user_id = auth.uid().
-- =====================================================================

create extension if not exists pgcrypto;

-- --------------------------------------------------------------- oferta
create table if not exists public.organic_offers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product     text not null,
  audience    text not null,
  pain        text not null,
  outcome     text not null,
  price       text,
  link        text not null check (link ~ '^https://'),
  proof       text,
  niche       text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- páginas
create table if not exists public.organic_pages (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  offer_id         uuid not null references public.organic_offers(id) on delete cascade,
  page_type        text not null check (page_type in ('oferta','guia','comparacao','erros','faq','isca')),
  slug             text not null,
  title            text not null,
  meta_description text not null,
  h1               text not null,
  body_md          text not null,
  faq              jsonb not null default '[]'::jsonb,
  keywords         text[] not null default '{}',
  schema           jsonb not null default '{}'::jsonb,
  status           text not null default 'draft' check (status in ('draft','published')),
  created_at       timestamptz not null default now(),
  unique (offer_id, slug)
);

-- ---------------------------------------------------------------- conteúdo
create table if not exists public.organic_content (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  offer_id     uuid not null references public.organic_offers(id) on delete cascade,
  platform     text not null,
  angle        text not null,
  hook         text not null,
  script       text not null,
  caption      text not null,
  hashtags     text[] not null default '{}',
  cta          text not null,
  scheduled_for timestamptz,
  status       text not null default 'idea' check (status in ('idea','scheduled','posted')),
  created_at   timestamptz not null default now()
);

-- --------------------------------------------------------------- indicação
create table if not exists public.organic_referrals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  offer_id     uuid not null references public.organic_offers(id) on delete cascade,
  code         text not null unique,
  label        text,
  offer_url    text not null check (offer_url ~ '^https://'),
  clicks       integer not null default 0,
  conversions  integer not null default 0,
  reward_cents integer not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.organic_clicks (
  id          bigint generated always as identity primary key,
  referral_id uuid not null references public.organic_referrals(id) on delete cascade,
  code        text not null,
  ip_hash     text,
  user_agent  text,
  referer     text,
  created_at  timestamptz not null default now()
);

create index if not exists organic_clicks_referral_idx on public.organic_clicks (referral_id, created_at desc);

-- ------------------------------------------------------------------ RLS
alter table public.organic_offers    enable row level security;
alter table public.organic_pages     enable row level security;
alter table public.organic_content   enable row level security;
alter table public.organic_referrals enable row level security;
alter table public.organic_clicks    enable row level security;

do $$ begin
  create policy "organic_offers_owner" on public.organic_offers
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "organic_pages_owner" on public.organic_pages
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "organic_content_owner" on public.organic_content
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "organic_referrals_owner" on public.organic_referrals
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "organic_clicks_owner_read" on public.organic_clicks
    for select using (
      exists (
        select 1 from public.organic_referrals r
         where r.id = organic_clicks.referral_id and r.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------- contador de clique
create or replace function public.organic_register_click(
  p_code     text,
  p_ip_hash  text,
  p_user_agent text,
  p_referer  text
)
returns table (offer_url text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id    uuid;
  v_url   text;
begin
  select r.id, r.offer_url into v_id, v_url
    from public.organic_referrals r
   where r.code = p_code;

  if v_id is null then
    return;
  end if;

  insert into public.organic_clicks (referral_id, code, ip_hash, user_agent, referer)
  values (v_id, p_code, p_ip_hash, left(coalesce(p_user_agent,''), 400), left(coalesce(p_referer,''), 400));

  update public.organic_referrals
     set clicks = clicks + 1
   where id = v_id;

  return query select v_url;
end $$;

revoke all on function public.organic_register_click(text, text, text, text) from public;
revoke all on function public.organic_register_click(text, text, text, text) from anon, authenticated;
grant execute on function public.organic_register_click(text, text, text, text) to service_role;
