-- Extend provider identity mapping to TikTok Ads.
alter table public.campaign_provider_identities
  drop constraint if exists campaign_provider_identities_channel_check;

alter table public.campaign_provider_identities
  add constraint campaign_provider_identities_channel_check
  check (channel in ('meta', 'google', 'tiktok'));

comment on table public.campaign_provider_identities is
  'Auditable mapping from a Ninja local campaign UUID to its native Meta, Google Ads or TikTok campaign ID.';
