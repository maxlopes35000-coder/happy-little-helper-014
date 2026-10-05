drop policy if exists c12_provider_rate_limit_select on public.ninja_provider_rate_limits;
create policy c12_provider_rate_limit_select on public.ninja_provider_rate_limits for select to authenticated using (false);
revoke execute on function public.claim_ninja_job(text,integer) from anon, authenticated;
revoke execute on function public.try_consume_ninja_provider_token(text) from anon, authenticated;
revoke execute on function public.requeue_ninja_job(uuid,text,boolean) from anon, authenticated;
create or replace function public.run_ninja_operational_cleanup()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_run uuid := gen_random_uuid(); v_deleted jsonb := '{}'::jsonb; v_days integer; v_count bigint;
begin
  insert into public.ninja_cleanup_runs(id,status) values(v_run,'running');
  select retention_days into v_days from public.ninja_retention_policies where resource_key='api_idempotency' and enabled;
  if v_days is not null then delete from public.ninja_api_idempotency where created_at < now()-make_interval(days=>v_days); get diagnostics v_count=row_count; v_deleted:=jsonb_set(v_deleted,'{api_idempotency}',to_jsonb(v_count),true); end if;
  select retention_days into v_days from public.ninja_retention_policies where resource_key='api_audit' and enabled;
  if v_days is not null then delete from public.ninja_api_audit where created_at < now()-make_interval(days=>v_days); get diagnostics v_count=row_count; v_deleted:=jsonb_set(v_deleted,'{api_audit}',to_jsonb(v_count),true); end if;
  select retention_days into v_days from public.ninja_retention_policies where resource_key='webhook_events' and enabled;
  if v_days is not null then delete from public.ninja_webhook_events where received_at < now()-make_interval(days=>v_days); get diagnostics v_count=row_count; v_deleted:=jsonb_set(v_deleted,'{webhook_events}',to_jsonb(v_count),true); end if;
  select retention_days into v_days from public.ninja_retention_policies where resource_key='job_attempts' and enabled;
  if v_days is not null then delete from public.ninja_job_attempts where finished_at is not null and finished_at < now()-make_interval(days=>v_days); get diagnostics v_count=row_count; v_deleted:=jsonb_set(v_deleted,'{job_attempts}',to_jsonb(v_count),true); end if;
  select retention_days into v_days from public.ninja_retention_policies where resource_key='cleanup_runs' and enabled;
  if v_days is not null then delete from public.ninja_cleanup_runs where finished_at is not null and finished_at < now()-make_interval(days=>v_days) and id<>v_run; end if;
  update public.ninja_cleanup_runs set status='completed',finished_at=now(),deleted_by_resource=v_deleted where id=v_run;
  return jsonb_build_object('runId',v_run,'status','completed','deleted',v_deleted);
exception when others then
  update public.ninja_cleanup_runs set status='failed',finished_at=now(),error_message=left(sqlerrm,1000) where id=v_run; raise;
end; $$;
revoke all on function public.run_ninja_operational_cleanup() from public;
grant execute on function public.run_ninja_operational_cleanup() to service_role;
