alter table public.leads
  add column if not exists visitor_id text,
  add column if not exists session_id text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_term text,
  add column if not exists utm_content text;

create index if not exists leads_project_session_idx on public.leads(project_id, session_id);
create index if not exists leads_project_visitor_idx on public.leads(project_id, visitor_id);

create index if not exists tracking_events_project_utm_idx
  on public.tracking_events(project_id, utm_source, utm_campaign, created_at);
