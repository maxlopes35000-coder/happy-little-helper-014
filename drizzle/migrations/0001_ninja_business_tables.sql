-- PRODUCTS / OFFERS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  type text not null default 'digital',
  description text,
  status text not null default 'draft',
  price_cents integer not null default 0,
  currency text not null default 'BRL',
  cost_cents integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  channel text not null default 'meta',
  status text not null default 'active',
  daily_budget_cents integer not null default 0,
  spend_cents integer not null default 0,
  clicks integer not null default 0,
  impressions integer not null default 0,
  conversions integer not null default 0,
  data_kind public.data_kind not null default 'OBSERVED',
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  email text,
  name text,
  phone text,
  first_source text,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  status text not null default 'paid',
  amount_cents integer not null default 0,
  fee_cents integer not null default 0,
  currency text not null default 'BRL',
  utm_source text, utm_medium text, utm_campaign text, utm_term text, utm_content text,
  data_kind public.data_kind not null default 'OBSERVED',
  created_at timestamptz not null default now()
);

create table public.tracking_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  event_name text not null,
  event_id text,
  visitor_id text,
  session_id text,
  url text,
  utm_source text, utm_medium text, utm_campaign text, utm_term text, utm_content text,
  value_cents integer,
  properties jsonb not null default '{}'::jsonb,
  data_kind public.data_kind not null default 'OBSERVED',
  created_at timestamptz not null default now()
);

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null,
  category text not null default 'other',
  status text not null default 'disconnected',
  config jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  unique (project_id, provider)
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  detail text,
  severity text not null default 'info',
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.products (project_id, created_at);
create index on public.campaigns (project_id, created_at);
create index on public.orders (project_id, created_at);
create index on public.orders (campaign_id);
create index on public.customers (project_id, created_at);
create index on public.tracking_events (project_id, created_at);
create index on public.tracking_events (visitor_id);
create index on public.tracking_events (session_id);
create index on public.alerts (project_id, created_at);

grant select, insert, update, delete on
  public.products, public.campaigns, public.customers, public.orders,
  public.tracking_events, public.integrations, public.alerts to authenticated;
grant all on
  public.products, public.campaigns, public.customers, public.orders,
  public.tracking_events, public.integrations, public.alerts to service_role;

alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.tracking_events enable row level security;
alter table public.integrations enable row level security;
alter table public.alerts enable row level security;

create policy "p_all" on public.products for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "c_all" on public.campaigns for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "cu_all" on public.customers for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "o_all" on public.orders for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "te_all" on public.tracking_events for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "i_all" on public.integrations for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy "a_all" on public.alerts for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));


-- Persistent onboarding state (8-step flow)
CREATE TABLE IF NOT EXISTS onboarding_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  current_step integer NOT NULL DEFAULT 1 CHECK (current_step BETWEEN 1 AND 8),
  completed boolean NOT NULL DEFAULT false,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE onboarding_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own onboarding progress"
ON onboarding_progress
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
