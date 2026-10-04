-- C8 GROWTH: CRM / FUNNELS / AUTOMATION / ALERTS / EXPERIMENTS / SUPPORT
create table if not exists public.contact_interactions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  lead_id uuid not null references public.crm_leads(id) on delete cascade,
  channel text not null check (channel in ('email','sms','whatsapp','phone','web','system')),
  direction text not null default 'outbound' check (direction in ('inbound','outbound','system')),
  event_type text not null,
  summary text,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists contact_interactions_lead_idx on public.contact_interactions(project_id, lead_id, occurred_at desc);

alter table public.crm_leads add column if not exists email_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists sms_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists whatsapp_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists opt_in_source text;

create table if not exists public.funnel_definitions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  stages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.funnel_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  funnel_id uuid not null references public.funnel_definitions(id) on delete cascade,
  lead_id uuid not null references public.crm_leads(id) on delete cascade,
  stage_id text not null,
  entered_at timestamptz not null default now(),
  exited_at timestamptz
);
create index if not exists funnel_entries_project_idx on public.funnel_entries(project_id, funnel_id, stage_id, entered_at desc);

create table if not exists public.automation_human_confirmations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  workflow_id uuid not null references public.crm_automation_workflows(id) on delete cascade,
  confirmation_type text not null check (confirmation_type in ('money','bulk_message')),
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists automation_human_confirmations_active_idx
  on public.automation_human_confirmations(project_id, workflow_id, confirmation_type)
  where revoked_at is null;

alter table public.crm_automation_workflows add column if not exists requires_human_confirmation boolean not null default false;
alter table public.crm_automation_workflows add column if not exists confirmation_scope text;
alter table public.crm_automation_workflows add column if not exists channel text;
alter table public.crm_automation_workflows add column if not exists consent_required boolean not null default false;

create table if not exists public.experiments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  status text not null default 'draft' check (status in ('draft','running','completed','paused')),
  variant_a text not null,
  variant_b text not null,
  min_sample_per_variant integer not null default 100 check (min_sample_per_variant >= 2),
  confidence_level numeric(5,4) not null default 0.95 check (confidence_level > 0 and confidence_level < 1),
  winner text check (winner in ('A','B')),
  winner_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.experiment_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  experiment_id uuid not null references public.experiments(id) on delete cascade,
  variant text not null check (variant in ('A','B')),
  sample_size integer not null default 0 check (sample_size >= 0),
  conversions integer not null default 0 check (conversions >= 0),
  updated_at timestamptz not null default now(),
  unique(experiment_id, variant)
);

create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  alert_type text not null,
  in_app boolean not null default true,
  email boolean not null default false,
  push boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, user_id, alert_type)
);

create table if not exists public.support_articles (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  slug text not null,
  title text not null,
  body text not null,
  category text not null default 'geral',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, slug)
);
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.contact_interactions, public.funnel_definitions, public.funnel_entries, public.automation_human_confirmations, public.experiments, public.experiment_results, public.notification_preferences, public.support_articles, public.support_tickets to authenticated;
grant all on all tables in schema public to service_role;

alter table public.contact_interactions enable row level security;
alter table public.funnel_definitions enable row level security;
alter table public.funnel_entries enable row level security;
alter table public.automation_human_confirmations enable row level security;
alter table public.experiments enable row level security;
alter table public.experiment_results enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.support_articles enable row level security;
alter table public.support_tickets enable row level security;

create policy c8_contact_select on public.contact_interactions for select to authenticated using (public.can_access_project(project_id));
create policy c8_contact_write on public.contact_interactions for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_funnel_def_all on public.funnel_definitions for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_funnel_entries_all on public.funnel_entries for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_confirm_all on public.automation_human_confirmations for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_experiment_all on public.experiments for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_experiment_results_all on public.experiment_results for all to authenticated using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy c8_notification_all on public.notification_preferences for all to authenticated using (public.can_access_project(project_id) and user_id = auth.uid()) with check (public.can_access_project(project_id) and user_id = auth.uid());
create policy c8_support_articles_select on public.support_articles for select to authenticated using (project_id is null or public.can_access_project(project_id));
create policy c8_support_articles_manage on public.support_articles for all to authenticated using (project_id is null or public.can_access_project(project_id)) with check (project_id is null or public.can_access_project(project_id));
create policy c8_support_tickets_all on public.support_tickets for all to authenticated using (public.can_access_project(project_id) and user_id = auth.uid()) with check (public.can_access_project(project_id) and user_id = auth.uid());
