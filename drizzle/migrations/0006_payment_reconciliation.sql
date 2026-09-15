-- NINJA PAY -> ORDER -> REVENUE reconciliation fields.
-- Provider identifiers are stored on the order so webhook processing is auditable and idempotent.
alter table public.orders
  add column if not exists payment_provider text,
  add column if not exists payment_id text,
  add column if not exists paid_at timestamptz,
  add column if not exists payment_metadata jsonb not null default '{}'::jsonb;

create unique index if not exists orders_provider_payment_uidx
  on public.orders (payment_provider, payment_id)
  where payment_provider is not null and payment_id is not null;

create index if not exists orders_paid_at_idx on public.orders (project_id, paid_at);

comment on column public.orders.payment_provider is 'Verified payment provider that confirmed this order.';
comment on column public.orders.payment_id is 'Provider-side payment identifier used for reconciliation.';
comment on column public.orders.paid_at is 'Timestamp when payment confirmation was accepted by NINJA.';
comment on column public.orders.payment_metadata is 'Sanitized provider metadata retained for reconciliation/audit.';
