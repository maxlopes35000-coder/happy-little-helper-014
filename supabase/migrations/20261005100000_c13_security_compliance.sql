create extension if not exists pgcrypto;
-- C13 security/conformity: session controls, security audit and fraud review.
-- The auth.sessions access helpers are intentionally callable only by service_role.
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
alter table public.ninja_security_audit enable row level security;
alter table public.ninja_fraud_alerts enable row level security;
drop policy if exists c13_audit_select on public.ninja_security_audit;
create policy c13_audit_select on public.ninja_security_audit for select to authenticated using (actor_user_id=(select auth.uid()) or (project_id is not null and public.can_access_project(project_id)));
drop policy if exists c13_fraud_select on public.ninja_fraud_alerts;
create policy c13_fraud_select on public.ninja_fraud_alerts for select to authenticated using (project_id is not null and public.can_access_project(project_id));
revoke insert,update,delete on public.ninja_security_audit,public.ninja_fraud_alerts from anon,authenticated;
create or replace function public.ninja_list_user_sessions(p_user_id uuid)
returns table(id uuid,created_at timestamptz,updated_at timestamptz,not_after timestamptz,user_agent text,ip inet,tag text)
language sql security definer set search_path=pg_catalog,auth,public
as $$ select id,created_at,updated_at,not_after,user_agent,ip,tag from auth.sessions where user_id=p_user_id and (not_after is null or not_after>now()) order by updated_at desc $$;
create or replace function public.ninja_revoke_user_session(p_user_id uuid,p_session_id uuid)
returns boolean language sql security definer set search_path=pg_catalog,auth,public
as $$ delete from auth.sessions where user_id=p_user_id and id=p_session_id returning true $$;
revoke all on function public.ninja_list_user_sessions(uuid) from public,anon,authenticated;
revoke all on function public.ninja_revoke_user_session(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ninja_list_user_sessions(uuid) to service_role;
grant execute on function public.ninja_revoke_user_session(uuid,uuid) to service_role;

create or replace function public.ninja_flag_refund_fraud()
returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$
declare refund_count integer; distinct_buyers integer; fingerprint text;
begin
 if lower(coalesce(new.status,new.payment_status,'')) not in ('refunded','refund') then return new; end if;
 select count(*) into refund_count from public.orders where project_id=new.project_id and customer_id=new.customer_id and lower(coalesce(status,payment_status,'')) in ('refunded','refund');
 if refund_count >= 2 then
   fingerprint:=encode(digest(coalesce(new.customer_id::text,''),'sha256'),'hex');
   insert into public.ninja_fraud_alerts(project_id,buyer_fingerprint,reason_code,evidence,severity,status) values(new.project_id,fingerprint,'REPEATED_REFUNDS',jsonb_build_object('observed_refund_count',refund_count,'source','orders'),'medium','review_required');
 end if;
 if new.session_id is not null then
   select count(distinct customer_id) into distinct_buyers from public.orders where project_id=new.project_id and session_id=new.session_id and customer_id is not null;
   if distinct_buyers >= 3 then
     fingerprint:=encode(digest(new.session_id::text,'sha256'),'hex');
     insert into public.ninja_fraud_alerts(project_id,buyer_fingerprint,reason_code,evidence,severity,status) values(new.project_id,fingerprint,'MULTIPLE_BUYERS_SAME_SESSION',jsonb_build_object('observed_distinct_buyers',distinct_buyers,'source','orders'),'high','review_required');
   end if;
 end if;
 return new;
end $$;
revoke all on function public.ninja_flag_refund_fraud() from public,anon,authenticated;
drop trigger if exists ninja_flag_refund_fraud on public.orders;
create trigger ninja_flag_refund_fraud after insert or update of status,payment_status,session_id,customer_id on public.orders for each row execute function public.ninja_flag_refund_fraud();

revoke all on function public.run_ninja_operational_cleanup() from public,anon,authenticated;
grant execute on function public.run_ninja_operational_cleanup() to service_role;


-- Existing OAuth state rows are user-owned; expose only the owner's rows to authenticated clients.
drop policy if exists integration_oauth_states_owner on public.integration_oauth_states;
create policy integration_oauth_states_owner on public.integration_oauth_states for select to authenticated using ((select auth.uid())=user_id);
