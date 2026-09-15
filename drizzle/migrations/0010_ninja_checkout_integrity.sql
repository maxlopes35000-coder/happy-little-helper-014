-- NINJA COMMERCE / CHECKOUT INTEGRITY
-- Keeps checkout identity, payment reconciliation and attribution context first-class.

alter table public.orders
  add column if not exists visitor_id text,
  add column if not exists session_id text,
  add column if not exists click_id text,
  add column if not exists conversion_id text,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists paid_at timestamptz,
  add column if not exists payment_metadata jsonb not null default '{}'::jsonb,
  add column if not exists checkout_idempotency_key text;

-- A non-partial unique index is intentional: PostgreSQL still permits multiple
-- NULL idempotency keys, while non-NULL checkout keys become safely upsertable.
drop index if exists orders_project_checkout_idempotency_unique;
create unique index if not exists orders_project_checkout_idempotency_unique
  on public.orders(project_id, checkout_idempotency_key);

create index if not exists orders_project_visitor_created_idx
  on public.orders(project_id, visitor_id, created_at);

create index if not exists orders_project_click_id_idx
  on public.orders(project_id, click_id)
  where click_id is not null;

create index if not exists orders_project_conversion_id_idx
  on public.orders(project_id, conversion_id)
  where conversion_id is not null;

create index if not exists orders_project_payment_status_idx
  on public.orders(project_id, payment_status, created_at);

alter table public.orders
  drop constraint if exists orders_payment_status_check;

alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('pending','processing','paid','failed','refunded','cancelled'));

alter table public.orders
  drop constraint if exists orders_amount_cents_check;

alter table public.orders
  add constraint orders_amount_cents_check
  check (amount_cents >= 0);

alter table public.orders
  drop constraint if exists orders_fee_cents_check;

alter table public.orders
  add constraint orders_fee_cents_check
  check (fee_cents >= 0);
