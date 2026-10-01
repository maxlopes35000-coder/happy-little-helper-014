import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";

const BASE = "https://business-api.tiktok.com/open_api/v1.3";

type Json = Record<string, unknown>;

function record(value: unknown): Json {
  return value && typeof value === "object" ? value as Json : {};
}

function requiredId(value: string) {
  const id = value.trim();
  if (!/^\d{5,32}$/.test(id)) throw new Error("invalid_tiktok_advertiser_id");
  return id;
}

async function tiktokGet(path: string, token: string, params: Record<string, string>) {
  const url = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, { headers: { "Access-Token": token } });
  const payload = record(await response.json().catch(() => null));
  if (!response.ok || Number(payload.code ?? 0) !== 0) {
    throw new Error(`tiktok_api_failed:${response.status}:${String(payload.message ?? "unknown").slice(0, 120)}`);
  }
  return payload;
}

async function tiktokPost(path: string, token: string, body: Json) {
  const response = await fetch(BASE + path, {
    method: "POST",
    headers: { "Access-Token": token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = record(await response.json().catch(() => null));
  if (!response.ok || Number(payload.code ?? 0) !== 0) {
    throw new Error(`tiktok_api_failed:${response.status}:${String(payload.message ?? "unknown").slice(0, 120)}`);
  }
  return payload;
}

export async function listTikTokAdvertisers(input: {
  connectionId: string;
  projectId: string;
  userId: string;
}) {
  const token = await getStoredAccessToken(input.connectionId);
  const payload = await tiktokGet("/oauth2/advertiser/get/", token, {
    app_id: process.env.TIKTOK_CLIENT_KEY?.trim() ?? "",
    secret: process.env.TIKTOK_CLIENT_SECRET?.trim() ?? "",
  });
  const data = record(payload.data);
  const advertisers = Array.isArray(data.list) ? data.list : [];
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    source: "OBSERVADO",
    provider: "tiktok-ads",
    advertisers: advertisers.map((item) => {
      const row = record(item);
      return {
        advertiserId: String(row.advertiser_id ?? ""),
        advertiserName: typeof row.advertiser_name === "string" ? row.advertiser_name : undefined,
        currency: typeof row.currency === "string" ? row.currency : undefined,
      };
    }).filter((item) => item.advertiserId),
  };
}

export async function runTikTokAdsCampaignReport(input: {
  connectionId: string;
  projectId: string;
  userId: string;
  advertiserId: string;
  days?: number;
}) {
  const advertiserId = requiredId(input.advertiserId);
  const days = Math.max(1, Math.min(30, Math.floor(input.days ?? 7)));
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const token = await getStoredAccessToken(input.connectionId);

  const payload = await tiktokGet("/report/integrated/get/", token, {
    advertiser_id: advertiserId,
    service_type: "AUCTION",
    report_type: "BASIC",
    data_level: "AUCTION_CAMPAIGN",
    dimensions: JSON.stringify(["campaign_id", "stat_time_day"]),
    metrics: JSON.stringify(["spend", "impressions", "clicks", "conversion", "ctr"]),
    start_date: fmt(start),
    end_date: fmt(end),
    page: "1",
    page_size: "200",
    query_lifetime: "false",
  });

  const data = record(payload.data);
  const list = Array.isArray(data.list) ? data.list : [];
  const rows = list.map((item) => {
    const row = record(item);
    const metrics = record(row.metrics);
    const dimensions = record(row.dimensions);
    return {
      campaignId: String(dimensions.campaign_id ?? row.campaign_id ?? ""),
      date: String(dimensions.stat_time_day ?? row.stat_time_day ?? ""),
      spend: Number(metrics.spend ?? row.spend ?? 0),
      impressions: Number(metrics.impressions ?? row.impressions ?? 0),
      clicks: Number(metrics.clicks ?? row.clicks ?? 0),
      conversions: Number(metrics.conversion ?? row.conversion ?? 0),
      ctr: Number(metrics.ctr ?? row.ctr ?? 0),
    };
  }).filter((row) => row.campaignId);

  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return { source: "OBSERVADO", provider: "tiktok-ads", advertiserId, days, rows };
}
