create table if not exists public.ninja_ai_governance (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 autopilot_modules jsonb not null default '{}'::jsonb, demo_mode boolean not null default false,
 provider text, monthly_budget_cents integer not null default 0 check(monthly_budget_cents>=0),
 alert_threshold_percent integer not null default 80 check(alert_threshold_percent between 1 and 100),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(project_id));
create table if not exists public.ninja_ai_audit (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 user_id uuid references auth.users(id), provider text, interaction_type text not null,
 prompt_sanitized text, response_summary text, source_ids jsonb not null default '[]'::jsonb,
 suggested_action text, applied boolean not null default false, tool_name text, tool_allowed boolean not null default false,
 tokens_in integer, tokens_out integer, cost_cents integer not null default 0, created_at timestamptz not null default now());
create index if not exists ninja_ai_audit_project_created_idx on public.ninja_ai_audit(project_id,created_at desc);
create table if not exists public.ninja_ai_usage (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 provider text not null, period_start date not null, period_end date not null, requests integer not null default 0,
 tokens_in integer not null default 0, tokens_out integer not null default 0, cost_cents integer not null default 0,
 updated_at timestamptz not null default now(), unique(project_id,provider,period_start,period_end));
create table if not exists public.ninja_autopilot_audit (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 module_key text not null, rule_id text not null, authorized_by uuid references auth.users(id), authorized_at timestamptz,
 action_name text not null, action_payload jsonb not null default '{}'::jsonb, executed_at timestamptz not null default now(),
 changed_summary text, success boolean not null default false, error text);
create index if not exists ninja_autopilot_audit_project_idx on public.ninja_autopilot_audit(project_id,executed_at desc);
alter table public.ninja_ai_governance enable row level security;
alter table public.ninja_ai_audit enable row level security;
alter table public.ninja_ai_usage enable row level security;
alter table public.ninja_autopilot_audit enable row level security;
create policy c10_governance_all on public.ninja_ai_governance for all to authenticated using(public.can_access_project(project_id)) with check(public.can_access_project(project_id));
create policy c10_ai_audit_select on public.ninja_ai_audit for select to authenticated using(public.can_access_project(project_id));
create policy c10_ai_audit_insert on public.ninja_ai_audit for insert to authenticated with check(public.can_access_project(project_id));
create policy c10_usage_select on public.ninja_ai_usage for select to authenticated using(public.can_access_project(project_id));
create policy c10_autopilot_select on public.ninja_autopilot_audit for select to authenticated using(public.can_access_project(project_id));
create policy c10_autopilot_insert on public.ninja_autopilot_audit for insert to authenticated with check(public.can_access_project(project_id));
grant select,insert,update,delete on public.ninja_ai_governance,public.ninja_ai_audit,public.ninja_ai_usage,public.ninja_autopilot_audit to authenticated;
drop policy if exists c10_governance_all on public.ninja_ai_governance;
create policy c10_governance_select on public.ninja_ai_governance for select to authenticated using(public.can_access_project(project_id));
create policy c10_governance_manage on public.ninja_ai_governance for insert to authenticated with check(exists(select 1 from public.projects p join public.organization_members m on m.organization_id=p.organization_id where p.id=project_id and m.user_id=auth.uid() and m.role=any(array['Owner','Admin']::public.app_role[])));
create policy c10_governance_update on public.ninja_ai_governance for update to authenticated using(exists(select 1 from public.projects p join public.organization_members m on m.organization_id=p.organization_id where p.id=project_id and m.user_id=auth.uid() and m.role=any(array['Owner','Admin']::public.app_role[]))) with check(exists(select 1 from public.projects p join public.organization_members m on m.organization_id=p.organization_id where p.id=project_id and m.user_id=auth.uid() and m.role=any(array['Owner','Admin']::public.app_role[])));
drop policy if exists c10_autopilot_insert on public.ninja_autopilot_audit;
create policy c10_autopilot_insert on public.ninja_autopilot_audit for insert to authenticated with check(public.can_access_project(project_id) and authorized_by=auth.uid());
drop policy if exists c10_ai_audit_insert on public.ninja_ai_audit;
create policy c10_ai_audit_insert on public.ninja_ai_audit for insert to authenticated with check(public.can_access_project(project_id) and (user_id is null or user_id=auth.uid()));
drop policy if exists c10_ai_audit_select on public.ninja_ai_audit;
create policy c10_ai_audit_select on public.ninja_ai_audit for select to authenticated using(public.can_access_project(project_id));