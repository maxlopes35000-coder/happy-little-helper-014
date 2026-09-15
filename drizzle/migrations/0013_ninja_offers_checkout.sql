-- NINJA COMMERCE / OFFERS + CHECKOUT IDENTITY
-- Completes the missing persisted Offer layer required by the Commerce -> Checkout flow.

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  slug text not null,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'BRL' check (currency in ('BRL','USD','EUR','GBP','CAD','MXN')),
  checkout_path text,
  payment_provider text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug)
);

alter table public.orders
  add column if not exists offer_id uuid references public.offers(id) on delete set null;

create index if not exists offers_project_product_idx
  on public.offers(project_id, product_id, created_at);

create index if not exists offers_project_status_idx
  on public.offers(project_id, status, created_at);

create index if not exists orders_project_offer_idx
  on public.orders(project_id, offer_id)
  where offer_id is not null;

grant select, insert, update, delete on public.offers to authenticated;
grant all on public.offers to service_role;

alter table public.offers enable row level security;

create policy "offers_access"
on public.offers for all to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

comment on table public.offers is 'Persisted commercial offers binding a product, price/currency and checkout identity.';
comment on column public.orders.offer_id is 'Canonical offer selected by checkout; preserves product/price context through payment reconciliation.';
