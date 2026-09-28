import type { CampaignDataProvider, CampaignMetricSnapshot, CampaignProviderReadiness } from "./campaign-data-provider";

export type TikTokAdsServerConfig = {
  accessToken: string;
  advertiserId: string;
  apiVersion?: string;
};

type TikTokReportRow = {
  dimensions?: { campaign_id?: string; stat_time_day?: string };
  metrics?: { spend?: string; impressions?: string; clicks?: string; conversion?: string; total_complete_payment?: string; complete_payment_value?: string };
};

function requireConfig(config: TikTokAdsServerConfig) {
  if (!config.accessToken || !config.advertiserId) throw new Error("TikTok Ads access token and advertiser ID are required");
}

export function createTikTokAdsProvider(config: TikTokAdsServerConfig): CampaignDataProvider {
  requireConfig(config);
  const baseUrl = `https://business-api.tiktok.com/open_api/${config.apiVersion ?? "v1.3"}`;

  async function request<T>(path: string, init: RequestInit = {}, query: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${baseUrl}/${path}`);\n    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value));\n    const response = await fetch(url, {
      ...init,
      headers: {
        "Access-Token": config.accessToken,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
    const payload = (await response.json()) as T & { code?: number; message?: string };
    if (!response.ok || (typeof payload.code === "number" && payload.code !== 0)) {
      throw new Error(payload.message ?? `TikTok Ads API request failed (${response.status})`);
    }
    return payload;
  }

  return {
    channel: "tiktok",
    async syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]> {
      const until = new Date();
      const body = await request<{ data?: { list?: TikTokReportRow[] } }>("report/integrated/get/", {
        method: "GET",
        headers: {},
      });
      const rows = body.data?.list ?? [];
      return rows.flatMap((row) => {
        const campaignId = row.dimensions?.campaign_id;
        const date = row.dimensions?.stat_time_day;
        if (!campaignId || !date || date < since.toISOString().slice(0, 10) || date > until.toISOString().slice(0, 10)) return [];
        const metrics = row.metrics ?? {};
        const conversionValue = Number(metrics.complete_payment_value);
        return [{
          campaignId,
          providerCampaignId: campaignId,
          channel: "tiktok" as const,
          observedAt: `${date}T23:59:59.000Z`,
          spendCents: Math.round(Number(metrics.spend ?? 0) * 100),
          impressions: Number(metrics.impressions ?? 0),
          clicks: Number(metrics.clicks ?? 0),
          conversions: Number(metrics.conversion ?? metrics.total_complete_payment ?? 0),
          ...(Number.isFinite(conversionValue) ? { revenueCents: Math.round(conversionValue * 100) } : {}),
          source: "tiktok-business-api",
        }];
      });
    },
    async readiness(): Promise<CampaignProviderReadiness> {
      try {
        await request<{ data?: unknown }>("campaign/get/", { method: "GET" }, { advertiser_id: config.advertiserId, page: "1", page_size: "1" });
        return { channel: "tiktok", configured: true, connected: true };
      } catch (error) {
        return { channel: "tiktok", configured: true, connected: false, lastError: error instanceof Error ? error.message : "TikTok authorization failed" };
      }
    },
  };
}
