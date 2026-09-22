-- Harden organization bootstrap RPC.
-- The RPC no longer needs SECURITY DEFINER: RLS permits the authenticated
-- owner to create the initial membership, after which normal org-role
-- policies protect workspace/project creation.

drop policy if exists "members self bootstrap" on public.organization_members;

create policy "members self bootstrap"
on public.organization_members
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.organizations o
    where o.id = organization_id
      and o.owner_id = (select auth.uid())
  )
);

alter function public.create_ninja_organization(text, text, text)
  security invoker;

revoke all on function public.create_ninja_organization(text, text, text) from public;
grant execute on function public.create_ninja_organization(text, text, text) to authenticated;
