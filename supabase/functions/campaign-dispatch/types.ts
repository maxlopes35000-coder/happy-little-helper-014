export type Channel =
  | "whatsapp"
  | "telegram"
  | "email"
  | "meta_ads"
  | "google_ads"
  | "whatsapp_group"
  | "facebook_group";

export type Envelope<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export type SendResult = {
  ok: boolean;
  providerId?: string;
  error?: string;
  skipped?: boolean;
};

export type CampaignRow = {
  id: string;
  user_id: string;
  name: string;
  product_name: string | null;
  offer_url: string;
  message_body: string;
  image_url: string | null;
  status: "draft" | "ready" | "running" | "paused" | "done";
  daily_cap: number;
};

export type TargetInput = {
  channel: Channel;
  address: string;
  display_name?: string | null;
  consent?: boolean;
  vars?: Record<string, string>;
};

export type MessageRow = {
  id: string;
  user_id: string;
  campaign_id: string;
  channel: Channel;
  address: string;
  rendered_body: string;
  status: "queued" | "sending" | "sent" | "failed" | "manual" | "skipped";
  attempts: number;
  max_attempts: number;
};

export type AccountConfig = Record<string, unknown>;

export type DispatchAction =
  | "save_account"
  | "create_campaign"
  | "list_campaigns"
  | "add_targets"
  | "enqueue"
  | "run"
  | "launch_ads"
  | "reset_failed"
  | "status";
