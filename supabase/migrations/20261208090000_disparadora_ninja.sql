-- =====================================================================
-- NINJA PROMAX · Sessão Disparadora Ninja (publicação assistida)
-- Projeto: piyqajwbrhewxisgkzgg
-- Escopo por dono: user_id = auth.uid().
--
-- A plataforma NÃO publica sozinha: a extensão assistente abre o compositor
-- oficial e o dono confirma o "publicar". Cada execução é registrada em
-- disparadora_runs. Nada de scraping, login automatizado ou clique automático.
-- =====================================================================

create extension if not exists pgcrypto;

-- --------------------------------------------------------------- sessões
create table if not exists public.disparadora_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name            text not null check (length(btrim(name)) between 2 and 120),
  status          text not null default 'draft'
                  check (status in ('draft','running','paused','stopped')),
  min_gap_seconds integer not null default 60
                  check (min_gap_seconds between 10 and 86400),
  max_gap_seconds integer not null default 180
                  check (max_gap_seconds between 10 and 86400),
  loop            boolean not null default true,
  last_started_at timestamptz,
  last_paused_at  timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (max_gap_seconds >= min_gap_seconds)
);

-- ---------------------------------------------------------------- itens
create table if not exists public.disparadora_items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  session_id       uuid not null references public.disparadora_sessions(id) on delete cascade,
  position         integer not null default 0,
  channel          text not null
                   check (channel in ('tiktok','kwai','facebook_page','facebook_group','instagram','youtube')),
  body             text not null check (length(body) between 1 and 5000),
  media_type       text not null default 'none'
                   check (media_type in ('none','image','video')),
  media_url        text check (media_url is null or media_url ~ '^https://'),
  creator_asset_id uuid references public.creator_assets(id) on delete set null,
  target_label     text,
  target_url       text check (target_url is null or target_url ~ '^https://'),
  status           text not null default 'pending'
                   check (status in ('pending','published','skipped','failed')),
  post_count       integer not null default 0 check (post_count >= 0),
  last_published_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists disparadora_items_session_idx
  on public.disparadora_items (session_id, position);

-- ------------------------------------------------------------- histórico
create table if not exists public.disparadora_runs (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  session_id  uuid not null references public.disparadora_sessions(id) on delete cascade,
  item_id     uuid references public.disparadora_items(id) on delete set null,
  channel     text not null,
  status      text not null check (status in ('published','skipped','failed')),
  note        text,
  created_at  timestamptz not null default now()
);

create index if not exists disparadora_runs_session_idx
  on public.disparadora_runs (session_id, created_at desc);

-- ------------------------------------------------------------ updated_at
create or replace function public.disparadora_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_disparadora_sessions_touch on public.disparadora_sessions;
create trigger trg_disparadora_sessions_touch
  before update on public.disparadora_sessions
  for each row execute function public.disparadora_touch_updated_at();

drop trigger if exists trg_disparadora_items_touch on public.disparadora_items;
create trigger trg_disparadora_items_touch
  before update on public.disparadora_items
  for each row execute function public.disparadora_touch_updated_at();

-- ------------------------------------------------------------------ RLS
alter table public.disparadora_sessions enable row level security;
alter table public.disparadora_items    enable row level security;
alter table public.disparadora_runs     enable row level security;

do $$ begin
  create policy "disparadora_sessions_owner" on public.disparadora_sessions
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "disparadora_items_owner" on public.disparadora_items
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
  create policy "disparadora_runs_owner" on public.disparadora_runs
    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
exception when duplicate_object then null; end $$;
