-- NINJA COMMERCE / CHECKOUT ATTRIBUTION IDENTITY
-- Preserve click/conversion identity from checkout through payment reconciliation.

alter table public.orders
  add column if not exists click_id text,
  add column if not exists conversion_id text;

create index if not exists orders_project_click_id_idx
  on public.orders(project_id, click_id)
  where click_id is not null;

create index if not exists orders_project_conversion_id_idx
  on public.orders(project_id, conversion_id)
  where conversion_id is not null;
