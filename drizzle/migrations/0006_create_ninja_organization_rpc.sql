create or replace function public.create_ninja_organization(
  p_name text,
  p_workspace_name text default 'Command Workspace',
  p_project_name text default 'NINJA PROMAX'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid;
  v_ws uuid;
  v_proj uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'organization_name_required';
  end if;

  insert into public.organizations (name, owner_id)
  values (trim(p_name), v_uid)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org, v_uid, 'Owner');

  insert into public.workspaces (organization_id, name)
  values (v_org, coalesce(nullif(trim(p_workspace_name), ''), 'Command Workspace'))
  returning id into v_ws;

  insert into public.projects (workspace_id, organization_id, name)
  values (v_ws, v_org, coalesce(nullif(trim(p_project_name), ''), 'NINJA PROMAX'))
  returning id into v_proj;

  return jsonb_build_object(
    'organization_id', v_org,
    'workspace_id', v_ws,
    'project_id', v_proj
  );
end;
$$;

revoke all on function public.create_ninja_organization(text, text, text) from public;
grant execute on function public.create_ninja_organization(text, text, text) to authenticated;