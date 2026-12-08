import { supabase } from "@/integrations/supabase/client";

export type Channel =
  | "whatsapp"
  | "telegram"
  | "email"
  | "meta_ads"
  | "google_ads"
  | "whatsapp_group"
  | "facebook_group";

export type Campaign = {
  id: string;
  name: string;
  product_name: string | null;
  offer_url: string;
  message_body: string;
  image_url: string | null;
  status: string;
  daily_cap: number;
};

export type StatusMap = {
  by_status: Record<string, number>;
  by_channel: Record<string, Record<string, number>>;
};

export type ManualLink = { channel: Channel; url: string };

type Envelope<T> = { ok: boolean; data?: T; error?: string };

export async function callDispatch<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("campaign-dispatch", {
    body: { action, payload },
  });
  if (error) throw new Error(error.message || "Falha de rede");
  const envelope = data as Envelope<T> | null;
  if (!envelope?.ok) throw new Error(envelope?.error ?? "Falha no disparo");
  return envelope.data as T;
}

export async function saveAccount(
  channel: Channel,
  config: Record<string, unknown>,
  label = "default",
) {
  return callDispatch<{ id: string }>("save_account", { channel, config, label });
}

export async function createCampaign(input: {
  name: string;
  product_name?: string | undefined;
  offer_url: string;
  message_body: string;
  image_url?: string | undefined;
  daily_cap?: number | undefined;
}) {
  return callDispatch<Campaign>("create_campaign", input);
}

export async function addTargets(
  campaignId: string,
  targets: Array<{
    channel: Channel;
    address: string;
    display_name?: string | undefined;
    consent?: boolean | undefined;
  }>,
) {
  return callDispatch<{ inserted: number }>("add_targets", {
    campaign_id: campaignId,
    targets,
  });
}

export async function enqueue(campaignId: string, channels: Channel[]) {
  return callDispatch<{
    queued: number;
    skipped: number;
    manual: number;
    manual_links: ManualLink[];
  }>("enqueue", { campaign_id: campaignId, channels });
}

export async function runBatch(campaignId: string, limit = 25) {
  return callDispatch<{
    processed: number;
    sent: number;
    failed: number;
    retried: number;
    remaining: number;
    capped?: boolean;
  }>("run", { campaign_id: campaignId, limit });
}

export async function launchAds(campaignId: string, channel: "meta_ads" | "google_ads") {
  return callDispatch<{ ok: boolean; providerId?: string }>("launch_ads", {
    campaign_id: campaignId,
    channel,
  });
}

export async function resetFailed(campaignId: string) {
  return callDispatch<{ requeued: number }>("reset_failed", { campaign_id: campaignId });
}

export async function fetchStatus(campaignId: string) {
  return callDispatch<StatusMap>("status", { campaign_id: campaignId });
}
