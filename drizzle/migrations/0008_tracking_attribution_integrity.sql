-- NINJA TRACK 2.0 integrity hardening
-- Prevent duplicate attribution touchpoints for the same project/order/event.

create unique index if not exists attribution_touchpoints_project_order_event_uidx
  on public.attribution_touchpoints (project_id, order_id, event_id)
  where order_id is not null and event_id is not null;

alter table public.attribution_touchpoints
  add constraint attribution_touchpoints_revenue_non_negative
  check (value_cents is null or value_cents >= 0);

alter table public.attribution_results
  add constraint attribution_results_revenue_non_negative
  check (revenue_cents >= 0);

comment on index public.attribution_touchpoints_project_order_event_uidx is
  'Replay-safe attribution touchpoints per project/order/event.';
