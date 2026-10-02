import type { CampaignDataProvider, CampaignMetricSnapshot, CampaignProviderReadiness } from "./campaign-data-provider";
import type { TikTokProvider } from "./tiktok-ads-runtime";
import {
  buildTikTokCampaignCommand,
  normalizeTikTokMetrics,
  type TikTokCampaignInput,
  type TikTokMetricsPayload,
} from "./tiktok-ads-contract";

export type TikTokAdsServerConfig = {
  accessToken: string;
  advertiserId: string;
  apiVersion?: string;
};

type TikTokReportRow = {
  dimensions?: { campaign_id?: string; stat_time_day?: string };
  metrics?: {
    spend?: string;
    impressions?: string;
    clicks?: string;
    conversion?: string;
    total_complete_payment?: string;
    complete_payment_value?: string;
  };
};

type TikTokApiResponse<T> = T & {
  code?: number;
  message?: string;
};

type TikTokReportData = {
  list?: TikTokReportRow[];
  page_info?: {
    page?: number;
    page_size?: number;
    total_page?: number;
  };
};

const MAX_REPORT_PAGES = 100;

function requireConfig(config: TikTokAdsServerConfig) {
  if (!config.accessToken || !config.advertiserId) {
    throw new Error("TikTok Ads access token and advertiser ID are required");
  }
}

function requireConfiguredAdvertiser(requestedAdvertiserId: string, configuredAdvertiserId: string) {
  if (requestedAdvertiserId.trim() !== configuredAdvertiserId.trim()) {
    throw new Error("TikTok Ads advertiser ID does not match the configured provider.");
  }
}

export function createTikTokAdsProvider(config: TikTokAdsServerConfig): CampaignDataProvider {
  requireConfig(config);
  const baseUrl = `https://business-api.tiktok.com/open_api/${config.apiVersion ?? "v1.3"}`;

  async function request<T>(path: string, init: RequestInit = {}, query: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${baseUrl}/${path}`);
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value));

    const response = await fetch(url, {
      ...init,
      headers: {
        "Access-Token": config.accessToken,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
    const payload = (await response.json()) as TikTokApiResponse<T>;

    if (!response.ok || (typeof payload.code === "number" && payload.code !== 0)) {
      throw new Error(payload.message ?? `TikTok Ads API request failed (${response.status})`);
    }

    return payload;
  }

  return {
    channel: "tiktok",
    async syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]> {
      const until = new Date();
      const startDate = since.toISOString().slice(0, 10);
      const endDate = until.toISOString().slice(0, 10);
      const rows: TikTokReportRow[] = [];
      let page = 1;
      let totalPages = 1;

      while (page <= totalPages && page <= MAX_REPORT_PAGES) {
        const body = await request<{ data?: TikTokReportData }>(
          "report/integrated/get/",
          { method: "GET" },
          {
            advertiser_id: config.advertiserId,
            report_type: "BASIC",
            data_level: "AUCTION_CAMPAIGN",
            dimensions: JSON.stringify(["campaign_id", "stat_time_day"]),
            metrics: JSON.stringify([
              "spend",
              "impressions",
              "clicks",
              "conversion",
              "total_complete_payment",
              "complete_payment_value",
            ]),
            start_date: startDate,
            end_date: endDate,
            page: String(page),
            page_size: "1000",
          },
        );

        rows.push(...(body.data?.list ?? []));
        totalPages = Math.min(Math.max(1, body.data?.page_info?.total_page ?? 1), MAX_REPORT_PAGES);
        page += 1;
      }

      return rows.flatMap((row) => {
        const campaignId = row.dimensions?.campaign_id;
        const date = row.dimensions?.stat_time_day;
        if (!campaignId || (date && (date < startDate || date > endDate))) return [];

        const metrics = row.metrics ?? {};
        const normalized = normalizeTikTokMetrics({
          spend: metrics.spend,
          impressions: metrics.impressions,
          clicks: metrics.clicks,
          conversions: metrics.conversion ?? metrics.total_complete_payment,
          conversionValue: metrics.complete_payment_value,
        });

        return [{
          campaignId,
          providerCampaignId: campaignId,
          channel: "tiktok" as const,
          observedAt: `${date || endDate}T23:59:59.000Z`,
          spendCents: normalized.spendCents,
          impressions: normalized.impressions,
          clicks: normalized.clicks,
          conversions: normalized.conversions,
          revenueCents: normalized.revenueCents,
          source: "tiktok-business-api",
        }];
      });
    },
    async readiness(): Promise<CampaignProviderReadiness> {
      try {
        await request<{ data?: unknown }>(
          "campaign/get/",
          { method: "GET" },
          { advertiser_id: config.advertiserId, page: "1", page_size: "1" },
        );
        return { channel: "tiktok", configured: true, connected: true };
      } catch (error) {
        return {
          channel: "tiktok",
          configured: true,
          connected: false,
          lastError: error instanceof Error ? error.message : "TikTok authorization failed",
        };
      }
    },
  };
}

export function createTikTokAdsRuntimeProvider(config: TikTokAdsServerConfig): TikTokProvider {
  requireConfig(config);
  const baseUrl = `https://business-api.tiktok.com/open_api/${config.apiVersion ?? "v1.3"}`;

  async function request<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${baseUrl}/${path}`, {
      method: "POST",
      headers: {
        "Access-Token": config.accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const payload = (await response.json()) as TikTokApiResponse<T>;

    if (!response.ok || (typeof payload.code === "number" && payload.code !== 0)) {
      throw new Error(payload.message ?? `TikTok Ads API request failed (${response.status})`);
    }

    return payload;
  }

  return {
    async createCampaign(input) {
      const commandInput: TikTokCampaignInput = {
        advertiserId: config.advertiserId,
        campaignName: input.campaignName,
        objective: input.objective,
        ...(input.dailyBudgetCents === undefined ? {} : { dailyBudgetCents: input.dailyBudgetCents }),
      };
      const command = buildTikTokCampaignCommand(commandInput);
      const payload = await request<{ data?: { campaign_id?: string } }>("campaign/create/", {
        advertiser_id: command.advertiserId,
        campaign_name: command.campaignName,
        objective_type: command.objective,
        budget_mode: "BUDGET_MODE_DAY",
        ...(command.dailyBudgetCents === undefined ? {} : { budget: command.dailyBudgetCents / 100 }),
      });
      const campaignId = payload.data?.campaign_id;
      if (!campaignId) throw new Error("O TikTok Ads não retornou o identificador da campanha.");

      await request("campaign/status/update/", {
        advertiser_id: command.advertiserId,
        campaign_ids: [campaignId],
        operation_status: "DISABLE",
      });

      return { id: campaignId, status: command.status };
    },
    async updateCampaign({ campaignId, status, dailyBudgetCents }) {
      if (status === "PAUSED") {
        await request("campaign/status/update/", {
          advertiser_id: config.advertiserId,
          campaign_ids: [campaignId],
          operation_status: "DISABLE",
        });
      }
      if (dailyBudgetCents !== undefined) {
        await request("campaign/update/", {
          advertiser_id: config.advertiserId,
          campaign_id: campaignId,
          budget: dailyBudgetCents / 100,
        });
      }
      return { id: campaignId, status: "PAUSED" };
    },
    async fetchMetrics({ advertiserId, campaignId }) {
      requireConfiguredAdvertiser(advertiserId, config.advertiserId);
      const today = new Date().toISOString().slice(0, 10);
      const rows: TikTokReportRow[] = [];
      let page = 1;
      let totalPages = 1;

      while (page <= totalPages && page <= MAX_REPORT_PAGES) {
        const payload = await request<{ data?: TikTokReportData }>("report/integrated/get/", {
          advertiser_id: advertiserId,
          report_type: "BASIC",
          data_level: "AUCTION_CAMPAIGN",
          dimensions: JSON.stringify(["campaign_id"]),
          metrics: JSON.stringify([
            "spend",
            "impressions",
            "clicks",
            "conversion",
            "total_complete_payment",
            "complete_payment_value",
          ]),
          start_date: today,
          end_date: today,
          ...(campaignId ? { filtering: JSON.stringify([{ field_name: "campaign_ids", filter_type: "IN", filter_value: JSON.stringify([campaignId]) }]) } : {}),
          page: String(page),
          page_size: "1000",
        });

        rows.push(...(payload.data?.list ?? []));
        totalPages = Math.min(Math.max(1, payload.data?.page_info?.total_page ?? 1), MAX_REPORT_PAGES);
        page += 1;
      }

      const row = rows[0];
      const metrics = row?.metrics ?? {};
      const normalized: TikTokMetricsPayload = {
        spend: metrics.spend,
        impressions: metrics.impressions,
        clicks: metrics.clicks,
        conversions: metrics.conversion ?? metrics.total_complete_payment,
        conversionValue: metrics.complete_payment_value,
      };
      return normalized;
    },
  };
}
