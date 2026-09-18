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
  v_user_id uuid := auth.uid();
  v_org_id uuid;
  v_workspace_id uuid;
  v_project_id uuid;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if nullif(btrim(p_name), '') is null then
    raise exception 'ORGANIZATION_NAME_REQUIRED';
  end if;

  insert into public.organizations (name, owner_id)
  values (btrim(p_name), v_user_id)
  returning id into v_org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org_id, v_user_id, 'Owner');

  insert into public.workspaces (organization_id, name)
  values (
    v_org_id,
    coalesce(nullif(btrim(p_workspace_name), ''), 'Command Workspace')
  )
  returning id into v_workspace_id;

  insert into public.projects (workspace_id, organization_id, name)
  values (
    v_workspace_id,
    v_org_id,
    coalesce(nullif(btrim(p_project_name), ''), 'NINJA PROMAX')
  )
  returning id into v_project_id;

  return jsonb_build_object(
    'organization_id', v_org_id,
    'workspace_id', v_workspace_id,
    'project_id', v_project_id
  );
end;
$$;

revoke all on function public.create_ninja_organization(text, text, text) from public;
grant execute on function public.create_ninja_organization(text, text, text) to authenticated;
