-- NINJA ATTRIBUTION RUNTIME INTEGRITY
-- One canonical touchpoint per project/order/event identity.

delete from public.attribution_touchpoints a
using public.attribution_touchpoints b
where a.project_id = b.project_id
  and a.order_id = b.order_id
  and a.event_id = b.event_id
  and a.event_id is not null
  and a.id > b.id;

create unique index if not exists attribution_touchpoints_project_order_event_uidx
  on public.attribution_touchpoints (project_id, order_id, event_id)
  where event_id is not null;

create index if not exists attribution_results_order_model_idx
  on public.attribution_results (order_id, model, created_at);

alter table public.attribution_touchpoints
  drop constraint if exists attribution_touchpoints_value_cents_check;

alter table public.attribution_touchpoints
  add constraint attribution_touchpoints_value_cents_check
  check (value_cents is null or value_cents >= 0);

alter table public.attribution_results
  drop constraint if exists attribution_results_revenue_cents_check;

alter table public.attribution_results
  add constraint attribution_results_revenue_cents_check
  check (revenue_cents >= 0);
