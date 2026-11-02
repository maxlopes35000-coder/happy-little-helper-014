create table if not exists public.ninja_security_audit (
 id uuid primary key default gen_random_uuid(), actor_user_id uuid, project_id uuid references public.projects(id) on delete set null,
 action text not null, target_type text, target_id text, ip inet, user_agent text, request_id text,
 metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists ninja_security_audit_created_idx on public.ninja_security_audit(created_at desc);
create index if not exists ninja_security_audit_actor_idx on public.ninja_security_audit(actor_user_id,created_at desc);
create table if not exists public.ninja_fraud_alerts (
 id uuid primary key default gen_random_uuid(), project_id uuid references public.projects(id) on delete cascade,
 buyer_fingerprint text, reason_code text not null, evidence jsonb not null default '{}'::jsonb,
 severity text not null default 'medium' check(severity in ('low','medium','high','critical')),
 status text not null default 'review_required' check(status in ('review_required','reviewed','dismissed','resolved')),
 reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists ninja_fraud_alerts_project_status_idx on public.ninja_fraud_alerts(project_id,status,created_at desc);
grant select on public.ninja_security_audit, public.ninja_fraud_alerts to authenticated;
grant all on public.ninja_security_audit, public.ninja_fraud_alerts to service_role;
alter table public.ninja_security_audit enable row level security;
alter table public.ninja_fraud_alerts enable row level security;
drop policy if exists c13_audit_select on public.ninja_security_audit;
create policy c13_audit_select on public.ninja_security_audit for select to authenticated using (actor_user_id=(select auth.uid()) or (project_id is not null and public.can_access_project(project_id)));
drop policy if exists c13_fraud_select on public.ninja_fraud_alerts;
create policy c13_fraud_select on public.ninja_fraud_alerts for select to authenticated using (project_id is not null and public.can_access_project(project_id));

create or replace function public.ninja_list_user_sessions(p_user_id uuid)
returns table(id uuid,created_at timestamptz,updated_at timestamptz,not_after timestamptz,user_agent text,ip inet,tag text)
language sql stable security definer set search_path=pg_catalog,auth,public
as $$ select s.id,s.created_at,s.updated_at,s.not_after,s.user_agent,s.ip,s.tag from auth.sessions s where s.user_id=p_user_id and (s.not_after is null or s.not_after>now()) order by s.updated_at desc nulls last $$;
create or replace function public.ninja_revoke_user_session(p_user_id uuid,p_session_id uuid)
returns boolean language sql security definer set search_path=pg_catalog,auth,public
as $$ with d as (delete from auth.sessions where user_id=p_user_id and id=p_session_id returning 1) select exists(select 1 from d) $$;
revoke all on function public.ninja_list_user_sessions(uuid) from public,anon,authenticated;
revoke all on function public.ninja_revoke_user_session(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ninja_list_user_sessions(uuid) to service_role;
grant execute on function public.ninja_revoke_user_session(uuid,uuid) to service_role;