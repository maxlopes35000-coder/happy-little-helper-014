-- NINJA COMMERCE / SALES + PAYMENT SUITE
-- Scope: checkout payment methods, global routing persistence, customer area,
-- subscriptions, affiliates, post-checkout offers and abandoned-cart recovery.

alter table public.orders
  add column if not exists payment_provider text,
  add column if not exists payment_method text,
  add column if not exists provider_payment_id text,
  add column if not exists billing_interval text,
  add column if not exists affiliate_id uuid,
  add column if not exists parent_order_id uuid references public.orders(id) on delete set null,
  add column if not exists paid_at timestamptz,
  add column if not exists checkout_completed_at timestamptz;

create index if not exists orders_provider_payment_idx
  on public.orders(project_id, payment_provider, provider_payment_id)
  where provider_payment_id is not null;

create index if not exists orders_affiliate_idx
  on public.orders(project_id, affiliate_id)
  where affiliate_id is not null;

create index if not exists orders_parent_order_idx
  on public.orders(project_id, parent_order_id)
  where parent_order_id is not null;

create table if not exists public.checkout_offer_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  step_type text not null check (step_type in ('upsell','downsell')),
  step_order integer not null default 1 check (step_order > 0),
  target_offer_id uuid not null references public.offers(id) on delete cascade,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(project_id, offer_id, step_type, step_order)
);

create index if not exists checkout_offer_steps_lookup_idx
  on public.checkout_offer_steps(project_id, offer_id, enabled, step_order);

create table if not exists public.customer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  provider text not null,
  provider_subscription_id text,
  status text not null default 'pending' check (status in ('pending','active','past_due','paused','cancelled','expired','failed')),
  currency text not null default 'BRL',
  amount_cents integer not null check (amount_cents > 0),
  interval text not null check (interval in ('week','month','quarter','year')),
  interval_count integer not null default 1 check (interval_count > 0),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, provider, provider_subscription_id)
);

create index if not exists customer_subscriptions_customer_idx
  on public.customer_subscriptions(project_id, customer_id, status);

create table if not exists public.customer_memberships (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  subscription_id uuid references public.customer_subscriptions(id) on delete set null,
  status text not null default 'active' check (status in ('active','paused','expired','revoked')),
  access_starts_at timestamptz not null default now(),
  access_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, customer_id, product_id, order_id)
);

create index if not exists customer_memberships_customer_idx
  on public.customer_memberships(project_id, customer_id, status);

create table if not exists public.affiliate_partners (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  name text not null,
  email text,
  code text not null,
  commission_type text not null default 'percentage' check (commission_type in ('percentage','fixed')),
  commission_value integer not null default 0 check (commission_value >= 0),
  status text not null default 'active' check (status in ('pending','active','paused','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, code)
);

create index if not exists affiliate_partners_project_status_idx
  on public.affiliate_partners(project_id, status);

create table if not exists public.affiliate_conversions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  affiliate_id uuid not null references public.affiliate_partners(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  commission_cents integer not null default 0 check (commission_cents >= 0),
  status text not null default 'pending' check (status in ('pending','approved','paid','reversed')),
  created_at timestamptz not null default now(),
  unique(project_id, affiliate_id, order_id)
);

create index if not exists affiliate_conversions_project_status_idx
  on public.affiliate_conversions(project_id, status, created_at);

create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  visitor_id text,
  session_id text,
  email text,
  currency text not null default 'BRL',
  amount_cents integer not null default 0 check (amount_cents >= 0),
  status text not null default 'open' check (status in ('open','recovered','expired','cancelled')),
  recovery_attempts integer not null default 0 check (recovery_attempts >= 0),
  last_recovery_at timestamptz,
  recovered_order_id uuid references public.orders(id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists abandoned_carts_recovery_idx
  on public.abandoned_carts(project_id, status, updated_at);

create unique index if not exists abandoned_carts_session_open_unique
  on public.abandoned_carts(project_id, session_id)
  where session_id is not null and status = 'open';

create table if not exists public.checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  visitor_id text,
  session_id text,
  affiliate_code text,
  country_code text,
  currency text,
  payment_method text,
  status text not null default 'started' check (status in ('started','payment_pending','paid','failed','expired','cancelled')),
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, idempotency_key)
);

create index if not exists checkout_sessions_project_status_idx
  on public.checkout_sessions(project_id, status, updated_at);

grant select, insert, update, delete on
  public.checkout_offer_steps,
  public.customer_subscriptions,
  public.customer_memberships,
  public.affiliate_partners,
  public.affiliate_conversions,
  public.abandoned_carts,
  public.checkout_sessions to authenticated;

grant all on
  public.checkout_offer_steps,
  public.customer_subscriptions,
  public.customer_memberships,
  public.affiliate_partners,
  public.affiliate_conversions,
  public.abandoned_carts,
  public.checkout_sessions to service_role;

alter table public.checkout_offer_steps enable row level security;
alter table public.customer_subscriptions enable row level security;
alter table public.customer_memberships enable row level security;
alter table public.affiliate_partners enable row level security;
alter table public.affiliate_conversions enable row level security;
alter table public.abandoned_carts enable row level security;
alter table public.checkout_sessions enable row level security;

create policy "checkout_offer_steps_access"
on public.checkout_offer_steps for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "customer_subscriptions_access"
on public.customer_subscriptions for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "customer_memberships_access"
on public.customer_memberships for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "affiliate_partners_access"
on public.affiliate_partners for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "affiliate_conversions_access"
on public.affiliate_conversions for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "abandoned_carts_access"
on public.abandoned_carts for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy "checkout_sessions_access"
on public.checkout_sessions for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

comment on table public.customer_subscriptions is 'Recurring billing state reconciled from an authorized payment provider.';
comment on table public.customer_memberships is 'Customer access entitlement generated from paid commerce events.';
comment on table public.affiliate_partners is 'Affiliate identities and commission policy for a project.';
comment on table public.abandoned_carts is 'Checkout sessions that did not reach a paid order and can enter recovery.';
