-- C3 COMMERCE INTEGRITY / SERVER-AUTHORITATIVE OUTCOMES
-- Commercial prices, payment outcomes, entitlements and provider-derived commissions
-- must not be writable directly by an authenticated browser client.

create schema if not exists private;

create or replace function private.can_manage_project(_project uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    join public.organization_members m
      on m.organization_id = p.organization_id
    where p.id = _project
      and m.user_id = auth.uid()
      and m.role in ('Owner'::public.app_role, 'Admin'::public.app_role, 'Manager'::public.app_role)
  );
$$;

revoke all on function private.can_manage_project(uuid) from public;
grant execute on function private.can_manage_project(uuid) to authenticated;

drop policy if exists "p_all" on public.products;
drop policy if exists "products_access" on public.products;
create policy "products_select_project_access"
on public.products for select to authenticated
using (public.can_access_project(project_id));
create policy "products_write_manager"
on public.products for all to authenticated
using (private.can_manage_project(project_id))
with check (private.can_manage_project(project_id));

drop policy if exists "offers_access" on public.offers;
create policy "offers_select_project_access"
on public.offers for select to authenticated
using (public.can_access_project(project_id));
create policy "offers_write_manager"
on public.offers for all to authenticated
using (private.can_manage_project(project_id))
with check (private.can_manage_project(project_id));

drop policy if exists "cu_all" on public.customers;
create policy "customers_select_project_access"
on public.customers for select to authenticated
using (public.can_access_project(project_id));
create policy "customers_write_manager"
on public.customers for all to authenticated
using (private.can_manage_project(project_id))
with check (private.can_manage_project(project_id));

drop policy if exists "o_all" on public.orders;
drop policy if exists "orders_project_access" on public.orders;
drop policy if exists "orders_access" on public.orders;
create policy "orders_select_project_access"
on public.orders for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "customer_subscriptions_access" on public.customer_subscriptions;
drop policy if exists "customer_subscriptions_project_access" on public.customer_subscriptions;
create policy "customer_subscriptions_select_project_access"
on public.customer_subscriptions for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "customer_memberships_access" on public.customer_memberships;
drop policy if exists "customer_memberships_project_access" on public.customer_memberships;
create policy "customer_memberships_select_project_access"
on public.customer_memberships for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "affiliate_conversions_access" on public.affiliate_conversions;
drop policy if exists "affiliate_conversions_project_access" on public.affiliate_conversions;
create policy "affiliate_conversions_select_project_access"
on public.affiliate_conversions for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "checkout_sessions_access" on public.checkout_sessions;
drop policy if exists "checkout_sessions_project_access" on public.checkout_sessions;
create policy "checkout_sessions_select_project_access"
on public.checkout_sessions for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "abandoned_carts_access" on public.abandoned_carts;
drop policy if exists "abandoned_carts_project_access" on public.abandoned_carts;
create policy "abandoned_carts_select_project_access"
on public.abandoned_carts for select to authenticated
using (public.can_access_project(project_id));

drop policy if exists "checkout_offer_steps_access" on public.checkout_offer_steps;
drop policy if exists "checkout_offer_steps_project_access" on public.checkout_offer_steps;
create policy "checkout_offer_steps_select_project_access"
on public.checkout_offer_steps for select to authenticated
using (public.can_access_project(project_id));
create policy "checkout_offer_steps_write_manager"
on public.checkout_offer_steps for all to authenticated
using (private.can_manage_project(project_id))
with check (private.can_manage_project(project_id));

drop policy if exists "affiliate_partners_access" on public.affiliate_partners;
drop policy if exists "affiliate_partners_project_access" on public.affiliate_partners;
create policy "affiliate_partners_select_project_access"
on public.affiliate_partners for select to authenticated
using (public.can_access_project(project_id));
create policy "affiliate_partners_write_manager"
on public.affiliate_partners for all to authenticated
using (private.can_manage_project(project_id))
with check (private.can_manage_project(project_id));

revoke insert, update, delete on public.orders,
  public.customer_subscriptions,
  public.customer_memberships,
  public.affiliate_conversions,
  public.checkout_sessions,
  public.abandoned_carts
from authenticated;
