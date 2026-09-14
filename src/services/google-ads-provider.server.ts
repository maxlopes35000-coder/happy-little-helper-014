import type { CampaignDataProvider, CampaignMetricSnapshot, CampaignProviderReadiness } from "./campaign-data-provider";

export type GoogleAdsServerConfig = {
  developerToken: string;
  customerId: string;
  accessToken: string;
  loginCustomerId?: string;
  apiVersion: string;
};

function customerPath(id: string) {
  return id.replace(/-/g, "");
}

export function createGoogleAdsProvider(config: GoogleAdsServerConfig): CampaignDataProvider {
  const customerId = customerPath(config.customerId);
  const baseUrl = `https://googleads.googleapis.com/${config.apiVersion}`;

  async function request<T>(path: string, body: unknown): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${config.accessToken}`,
      "developer-token": config.developerToken,
      "Content-Type": "application/json",
    };
    if (config.loginCustomerId) headers["login-customer-id"] = customerPath(config.loginCustomerId);
    const response = await fetch(`${baseUrl}/customers/${customerId}/${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const payload = await response.json() as T & { error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? `Google Ads API request failed (${response.status})`);
    return payload;
  }

  return {
    channel: "google",
    async syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]> {
      const until = new Date();
      const query = `SELECT campaign.id, segments.date, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date BETWEEN '${since.toISOString().slice(0, 10)}' AND '${until.toISOString().slice(0, 10)}'`;
      const body = await request<{ results?: Array<{ campaign?: { id?: string }; segments?: { date?: string }; metrics?: { costMicros?: string; impressions?: string; clicks?: string; conversions?: number; conversionsValue?: number } }> }>("googleAds:searchStream", { query });
      return (body.results ?? []).flatMap((row) => {
        const campaignId = row.campaign?.id;
        const date = row.segments?.date;
        if (!campaignId || !date) return [];
        const metrics = row.metrics ?? {};
        return [{
          campaignId,
          channel: "google" as const,
          observedAt: `${date}T23:59:59.000Z`,
          spendCents: Math.round(Number(metrics.costMicros ?? 0) / 10000),
          impressions: Number(metrics.impressions ?? 0),
          clicks: Number(metrics.clicks ?? 0),
          conversions: Number(metrics.conversions ?? 0),
          revenueCents: Number.isFinite(Number(metrics.conversionsValue)) ? Math.round(Number(metrics.conversionsValue) * 100) : undefined,
          source: "google-ads-api",
        }];
      });
    },
    async readiness(): Promise<CampaignProviderReadiness> {
      try {
        await request<{ results?: unknown[] }>("googleAds:searchStream", { query: "SELECT customer.id FROM customer LIMIT 1" });
        return { channel: "google", configured: true, connected: true };
      } catch (error) {
        return { channel: "google", configured: true, connected: false, lastError: error instanceof Error ? error.message : "Google Ads authorization failed" };
      }
    },
  };
}
