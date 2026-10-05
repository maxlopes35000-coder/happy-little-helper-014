-- C10 hardening: audit/usage/autopilot are append-only from trusted server paths.
-- Client users can consult governance telemetry but cannot forge AI/autopilot execution records.
revoke all on public.ninja_ai_audit, public.ninja_ai_usage, public.ninja_autopilot_audit from authenticated;
drop policy if exists c10_ai_audit_insert on public.ninja_ai_audit;
drop policy if exists c10_ai_audit_select on public.ninja_ai_audit;
drop policy if exists c10_usage_select on public.ninja_ai_usage;
drop policy if exists c10_autopilot_insert on public.ninja_autopilot_audit;
drop policy if exists c10_autopilot_select on public.ninja_autopilot_audit;

create policy c10_ai_audit_select on public.ninja_ai_audit
for select to authenticated using (public.can_access_project(project_id));

create policy c10_usage_select on public.ninja_ai_usage
for select to authenticated using (public.can_access_project(project_id));

create policy c10_autopilot_select on public.ninja_autopilot_audit
for select to authenticated using (public.can_access_project(project_id));

grant select on public.ninja_ai_audit, public.ninja_ai_usage, public.ninja_autopilot_audit to authenticated;
grant select, insert, update on public.ninja_ai_governance to authenticated;
