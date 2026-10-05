-- C8 security hardening: commerce mutation RPCs are server-only.
-- The application server authenticates the user before invoking these functions.
revoke all on function public.commerce_adjust_stock(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.commerce_promote_affiliate_commissions(uuid) from public, anon, authenticated;
revoke all on function public.commerce_mark_commission_paid(uuid, text) from public, anon, authenticated;

grant execute on function public.commerce_adjust_stock(uuid, integer, text) to service_role;
grant execute on function public.commerce_promote_affiliate_commissions(uuid) to service_role;
grant execute on function public.commerce_mark_commission_paid(uuid, text) to service_role;
