-- NINJA TRACKING HARDENING
-- Structured identity/attribution fields and integrity indexes.

alter table public.tracking_events
  add column if not exists source text,
  add column if not exists click_id text,
  add column if not exists conversion_id text,
  add column if not exists currency text;

update public.tracking_events
set
  source = coalesce(source, nullif(properties->>'source','')),
  click_id = coalesce(click_id, nullif(properties->>'click_id',''), nullif(properties->>'clickId','')),
  conversion_id = coalesce(conversion_id, nullif(properties->>'conversion_id',''), nullif(properties->>'conversionId','')),
  currency = coalesce(currency, nullif(upper(properties->>'currency'),''))
where properties is not null;

create index if not exists tracking_events_project_visitor_time_idx
  on public.tracking_events(project_id, visitor_id, occurred_at);

create index if not exists tracking_events_project_session_time_idx
  on public.tracking_events(project_id, session_id, occurred_at);

create index if not exists tracking_events_project_event_time_idx
  on public.tracking_events(project_id, event_name, occurred_at);

alter table public.tracking_events
  drop constraint if exists tracking_events_event_name_check;

alter table public.tracking_events
  add constraint tracking_events_event_name_check
  check (event_name in (
    'page_view', 'landing_view', 'button_click', 'lead', 'checkout_start',
    'purchase', 'refund', 'subscription', 'download', 'login',
    'lesson_started', 'lesson_completed', 'custom_event'
  ));

alter table public.tracking_events
  drop constraint if exists tracking_events_value_cents_check;

alter table public.tracking_events
  add constraint tracking_events_value_cents_check
  check (value_cents is null or value_cents >= 0);

alter table public.tracking_events
  drop constraint if exists tracking_events_currency_check;

alter table public.tracking_events
  add constraint tracking_events_currency_check
  check (currency is null or currency in ('BRL','USD','EUR','GBP','CAD','MXN'));
