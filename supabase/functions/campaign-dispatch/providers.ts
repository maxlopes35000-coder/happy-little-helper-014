import type { CampaignRow, SendResult } from "./types.ts";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

type JsonObject = Record<string, unknown>;

function isRecord(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const GRAPH = "https://graph.facebook.com/v21.0";

function need<T = string>(value: unknown, name: string): T {
  if (value === undefined || value === null || value === "") {
    throw new Error(`config_missing:${name}`);
  }
  return value as T;
}

function clip(value: string, max: number): string {
  const v = value.replace(/\s+/g, " ").trim();
  return v.length <= max ? v : v.slice(0, max - 1).trimEnd() + "…";
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function jsonOrThrow(res: Response, label: string): Promise<JsonObject> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const root = isRecord(data) ? data : {};
    const providerError = isRecord(root.error) ? root.error : {};
    const msg = providerError.message ?? providerError.status ?? root.message ?? `${label}_${res.status}`;
    throw new Error(String(msg));
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* WhatsApp Cloud API                                                  */
/* ------------------------------------------------------------------ */

export type WhatsAppConfig = {
  phone_number_id?: string;
  token?: string;
  template_name?: string;
  template_language?: string;
};

export async function sendWhatsApp(
  cfg: WhatsAppConfig,
  to: string,
  body: string,
): Promise<SendResult> {
  const phoneId = need(cfg.phone_number_id, "phone_number_id");
  const token = need(cfg.token, "token");

  const payload = cfg.template_name
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: cfg.template_name,
          language: { code: cfg.template_language || "pt_BR" },
          components: [{ type: "body", parameters: [{ type: "text", text: body }] }],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: true, body },
      };

  const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await jsonOrThrow(res, "whatsapp");
  const messages = Array.isArray(data.messages) ? data.messages : [];
  const firstMessage = isRecord(messages[0]) ? messages[0] : {};
  const id = firstMessage.id ?? data.message_id ?? data.id;
  return { ok: true, providerId: typeof id === "string" ? id : undefined };
}

/* ------------------------------------------------------------------ */
/* Telegram Bot API                                                    */
/* ------------------------------------------------------------------ */

export type TelegramConfig = {
  bot_token?: string;
};

export async function sendTelegram(
  cfg: TelegramConfig,
  chatId: string,
  body: string,
): Promise<SendResult> {
  const token = need(cfg.bot_token, "bot_token");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: body,
      disable_web_page_preview: false,
    }),
  });
  const data = await jsonOrThrow(res, "telegram");
  if (data.ok !== true) throw new Error(String(data.description ?? "telegram_not_ok"));
  const result = isRecord(data.result) ? data.result : {};
  return { ok: true, providerId: String(result.message_id ?? "") };
}

/* ------------------------------------------------------------------ */
/* Email · Resend                                                      */
/* ------------------------------------------------------------------ */

export type EmailConfig = {
  api_key?: string;
  from?: string;
  subject?: string;
  reply_to?: string;
};

export async function sendEmail(
  cfg: EmailConfig,
  to: string,
  body: string,
): Promise<SendResult> {
  const apiKey = need(cfg.api_key, "api_key");
  const from = need(cfg.from, "from");
  const subject = cfg.subject || "Sua oferta";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      reply_to: cfg.reply_to || undefined,
      html: `<div style="font-family:system-ui,sans-serif;line-height:1.6">${esc(
        body,
      ).replace(/\n/g, "<br>")}</div>`,
    }),
  });
  const data = await jsonOrThrow(res, "resend");
  return { ok: true, providerId: typeof data.id === "string" ? data.id : undefined };
}

/* ------------------------------------------------------------------ */
/* Meta Marketing API — cria campanha pausada                          */
/* ------------------------------------------------------------------ */

export type MetaAdsConfig = {
  access_token?: string;
  ad_account_id?: string;
  page_id?: string;
  pixel_id?: string;
  daily_budget_cents?: number;
  geo_countries?: string[];
  age_min?: number;
  age_max?: number;
};

async function graphPost(
  path: string,
  token: string,
  body: Record<string, unknown>,
): Promise<JsonObject> {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, access_token: token }),
  });
  return jsonOrThrow(res, "meta");
}

export async function createMetaCampaign(
  cfg: MetaAdsConfig,
  campaign: CampaignRow,
): Promise<SendResult> {
  const token = need(cfg.access_token, "access_token");
  const account = need(cfg.ad_account_id, "ad_account_id").replace(/^act_/, "");
  const pageId = need(cfg.page_id, "page_id");

  const hasPixel = Boolean(cfg.pixel_id);
  const campaignRes = await graphPost(`act_${account}/campaigns`, token, {
    name: campaign.name,
    objective: hasPixel ? "OUTCOME_SALES" : "OUTCOME_TRAFFIC",
    status: "PAUSED",
    buying_type: "AUCTION",
    special_ad_categories: ["NONE"],
  });
  const campaignId = campaignRes.id as string;

  const adsetRes = await graphPost(`act_${account}/adsets`, token, {
    name: `${campaign.name} — conjunto`,
    campaign_id: campaignId,
    daily_budget: String(Math.max(100, cfg.daily_budget_cents ?? 2000)),
    billing_event: "IMPRESSIONS",
    optimization_goal: hasPixel ? "OFFSITE_CONVERSIONS" : "LINK_CLICKS",
    bid_strategy: "LOWEST_COST_WITHOUT_CAP",
    status: "PAUSED",
    targeting: {
      geo_locations: { countries: cfg.geo_countries?.length ? cfg.geo_countries : ["BR"] },
      age_min: cfg.age_min ?? 18,
      age_max: cfg.age_max ?? 65,
    },
    ...(hasPixel
      ? { promoted_object: { pixel_id: cfg.pixel_id, custom_event_type: "PURCHASE" } }
      : {}),
  });
  const adsetId = adsetRes.id as string;

  const creativeRes = await graphPost(`act_${account}/adcreatives`, token, {
    name: `${campaign.name} — criativo`,
    object_story_spec: {
      page_id: pageId,
      link_data: {
        link: campaign.offer_url,
        message: campaign.message_body,
        name: campaign.product_name ?? campaign.name,
        picture: campaign.image_url ?? undefined,
        call_to_action: { type: "SHOP_NOW" },
      },
    },
  });
  const creativeId = creativeRes.id as string;

  const adRes = await graphPost(`act_${account}/ads`, token, {
    name: `${campaign.name} — anúncio`,
    adset_id: adsetId,
    creative: { creative_id: creativeId },
    status: "PAUSED",
  });

  return {
    ok: true,
    providerId: `campaign:${campaignId};adset:${adsetId};ad:${adRes.id}`,
  };
}

/* ------------------------------------------------------------------ */
/* Google Ads API — cria campanha Search pausada                       */
/* ------------------------------------------------------------------ */

export type GoogleAdsConfig = {
  developer_token?: string;
  client_id?: string;
  client_secret?: string;
  refresh_token?: string;
  customer_id?: string;
  login_customer_id?: string;
  daily_budget_micros?: number;
};

async function googleAccessToken(cfg: GoogleAdsConfig): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: need(cfg.client_id, "client_id"),
      client_secret: need(cfg.client_secret, "client_secret"),
      refresh_token: need(cfg.refresh_token, "refresh_token"),
    }),
  });
  const data = await jsonOrThrow(res, "google_token");
  if (typeof data.access_token !== "string") throw new Error("google_access_token_missing");
  return data.access_token;
}

async function googleMutate(
  access: string,
  developerToken: string,
  loginCustomerId: string,
  customerId: string,
  resource: string,
  operations: unknown[],
): Promise<JsonObject> {
  const res = await fetch(
    `https://googleads.googleapis.com/v18/customers/${customerId}/${resource}:mutate`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${access}`,
        "developer-token": developerToken,
        "login-customer-id": loginCustomerId,
      },
      body: JSON.stringify({ operations }),
    },
  );
  return jsonOrThrow(res, "google_ads");
}

export async function createGoogleCampaign(
  cfg: GoogleAdsConfig,
  campaign: CampaignRow,
): Promise<SendResult> {
  const developerToken = need(cfg.developer_token, "developer_token");
  const customerId = need(cfg.customer_id, "customer_id").replace(/-/g, "");
  const loginId = (cfg.login_customer_id || customerId).replace(/-/g, "");
  const access = await googleAccessToken(cfg);

  const budget = await googleMutate(
    access,
    developerToken,
    loginId,
    customerId,
    "campaignBudgets",
    [
      {
        create: {
          name: `${campaign.name} — orçamento`,
          amountMicros: String(cfg.daily_budget_micros ?? 20_000_000),
          deliveryMethod: "STANDARD",
          explicitlyShared: false,
        },
      },
    ],
  );
  const budgetName = budget?.results?.[0]?.resourceName as string;

  const created = await googleMutate(
    access,
    developerToken,
    loginId,
    customerId,
    "campaigns",
    [
      {
        create: {
          name: campaign.name,
          status: "PAUSED",
          advertisingChannelType: "SEARCH",
          campaignBudget: budgetName,
          manualCpc: {},
          networkSettings: {
            targetGoogleSearch: true,
            targetSearchNetwork: false,
            targetContentNetwork: false,
            targetPartnerSearchNetwork: false,
          },
        },
      },
    ],
  );
  const campaignName = created?.results?.[0]?.resourceName as string;

  const adGroup = await googleMutate(
    access,
    developerToken,
    loginId,
    customerId,
    "adGroups",
    [
      {
        create: {
          name: `${campaign.name} — grupo`,
          campaign: campaignName,
          type: "SEARCH_STANDARD",
          cpcBidMicros: "1000000",
          status: "PAUSED",
        },
      },
    ],
  );
  const adGroupName = adGroup?.results?.[0]?.resourceName as string;

  const lines = campaign.message_body
    .split(/[\n.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const headlines = [
    clip(campaign.product_name ?? campaign.name, 30),
    clip(lines[0] ?? "Oferta especial", 30),
    clip(lines[1] ?? "Clique e garanta o seu", 30),
    clip("Acesso imediato", 30),
  ].slice(0, 4);
  const descriptions = [
    clip(lines[2] ?? campaign.message_body, 90),
    clip(campaign.offer_url.replace(/^https?:\/\//, ""), 90),
  ];

  await googleMutate(access, developerToken, loginId, customerId, "adGroupAds", [
    {
      create: {
        adGroup: adGroupName,
        status: "PAUSED",
        ad: {
          finalUrls: [campaign.offer_url],
          responsiveSearchAd: {
            headlines: headlines.map((text) => ({ text })),
            descriptions: descriptions.map((text) => ({ text })),
          },
        },
      },
    },
  ]);

  return {
    ok: true,
    providerId: `campaign:${campaignName};adgroup:${adGroupName}`,
  };
}
