-- Persistent payment webhook events for distributed idempotency.
create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  status text not null default 'received',
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  unique (provider, provider_event_id)
);

create index if not exists payment_webhook_events_status_idx
  on public.payment_webhook_events (status, received_at);

grant all on public.payment_webhook_events to service_role;
revoke all on public.payment_webhook_events from authenticated;
alter table public.payment_webhook_events enable row level security;
