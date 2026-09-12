-- Explicit provider payment linkage for verified reconciliation.
alter table public.orders
  add column if not exists payment_provider text,
  add column if not exists provider_payment_id text;

create unique index if not exists orders_provider_payment_unique
  on public.orders (payment_provider, provider_payment_id)
  where provider_payment_id is not null;
