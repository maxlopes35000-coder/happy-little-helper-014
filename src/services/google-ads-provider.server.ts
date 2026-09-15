import type { CampaignDataProvider, CampaignMetricSnapshot, CampaignProviderReadiness } from "./campaign-data-provider";

export type GoogleAdsServerConfig = { developerToken: string; customerId: string; accessToken: string; loginCustomerId?: string; apiVersion: string };
type GoogleAdsRow = { campaign?: { id?: string }; segments?: { date?: string }; metrics?: { costMicros?: string; impressions?: string; clicks?: string; conversions?: number; conversionsValue?: number } };
const customerPath = (id: string) => id.replace(/-/g, "");

export function createGoogleAdsProvider(config: GoogleAdsServerConfig): CampaignDataProvider {
  const customerId = customerPath(config.customerId);
  const baseUrl = `https://googleads.googleapis.com/${config.apiVersion}`;
  async function request<T>(path: string, body: unknown): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${config.accessToken}`, "developer-token": config.developerToken, "Content-Type": "application/json" };
    if (config.loginCustomerId) headers["login-customer-id"] = customerPath(config.loginCustomerId);
    const response = await fetch(`${baseUrl}/customers/${customerId}/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    const payload = (await response.json()) as T & { error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? `Google Ads API request failed (${response.status})`);
    return payload;
  }
  return {
    channel: "google",
    async syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]> {
      const until = new Date();
      const query = `SELECT campaign.id, segments.date, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date BETWEEN '${since.toISOString().slice(0, 10)}' AND '${until.toISOString().slice(0, 10)}'`;
      const body = await request<Array<{ results?: GoogleAdsRow[] }>>("googleAds:searchStream", { query });
      return body.flatMap((chunk) => chunk.results ?? []).flatMap((row) => {
        const campaignId = row.campaign?.id, date = row.segments?.date;
        if (!campaignId || !date) return [];
        const m = row.metrics ?? {};
        const revenueCents = Number(m.conversionsValue);
        const snapshot: CampaignMetricSnapshot = {
          // Until identity resolution is performed, campaignId retains the
          // provider value for compatibility; providerCampaignId is the
          // explicit field used by the persistence/mapping layer.
          campaignId,
          providerCampaignId: campaignId,
          channel: "google",
          observedAt: `${date}T23:59:59.000Z`,
          spendCents: Math.round(Number(m.costMicros ?? 0) / 10000),
          impressions: Number(m.impressions ?? 0),
          clicks: Number(m.clicks ?? 0),
          conversions: Number(m.conversions ?? 0),
          source: "google-ads-api",
        };
        if (Number.isFinite(revenueCents)) snapshot.revenueCents = Math.round(revenueCents * 100);
        return [snapshot];
      });
    },
    async readiness(): Promise<CampaignProviderReadiness> {
      try { await request<Array<{ results?: unknown[] }>>("googleAds:searchStream", { query: "SELECT customer.id FROM customer LIMIT 1" }); return { channel: "google", configured: true, connected: true }; }
      catch (error) { return { channel: "google", configured: true, connected: false, lastError: error instanceof Error ? error.message : "Google Ads authorization failed" }; }
    },
  };
}
