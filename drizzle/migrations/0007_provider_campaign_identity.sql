-- Preserve provider-native campaign identity separately from Ninja's local campaign UUID.
-- Meta/Google campaign IDs are not guaranteed to be UUIDs and must never be
-- written into daily_metrics.campaign_id (which references campaigns.id).
alter table public.daily_metrics
  add column if not exists provider_campaign_id text;

create index if not exists daily_metrics_provider_campaign_idx
  on public.daily_metrics (project_id, channel, provider_campaign_id, metric_date desc);

create unique index if not exists daily_metrics_provider_identity_uq
  on public.daily_metrics (project_id, channel, provider_campaign_id, metric_date)
  where provider_campaign_id is not null;

comment on column public.daily_metrics.provider_campaign_id is
  'Native campaign identifier returned by the official Meta or Google Ads API. Nullable for legacy/local-only rows.';
