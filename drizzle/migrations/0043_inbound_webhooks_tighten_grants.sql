revoke all on public.inbound_webhook_secrets from anon, authenticated;
revoke all on public.inbound_webhook_endpoints from anon;
revoke all on public.inbound_webhook_events from anon;
revoke insert, update, delete, truncate on public.inbound_webhook_endpoints from authenticated;
revoke insert, update, delete, truncate on public.inbound_webhook_events from authenticated;
grant select on public.inbound_webhook_endpoints to authenticated;
grant select on public.inbound_webhook_events to authenticated;