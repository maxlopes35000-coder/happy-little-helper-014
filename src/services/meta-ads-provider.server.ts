import type { CampaignDataProvider, CampaignMetricSnapshot, CampaignProviderReadiness } from "./campaign-data-provider";

export const DEFAULT_META_GRAPH_API_VERSION = "v25.0";

export type MetaAdsServerConfig = {
  accessToken: string;
  adAccountId: string;
  graphApiVersion: string;
};

type MetaAction = { action_type?: string; value?: string };
type MetaInsightsRow = {
  campaign_id?: string;
  date_start?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  actions?: MetaAction[];
  action_values?: MetaAction[];
};

function accountPath(accountId: string) {
  return accountId.startsWith("act_") ? accountId : `act_${accountId}`;
}

function actionValue(actions: MetaAction[] | undefined, types: readonly string[]) {
  return (actions ?? [])
    .filter((action) => types.includes(action.action_type ?? ""))
    .reduce((sum, action) => sum + Number(action.value ?? 0), 0);
}

export function createMetaAdsProvider(config: MetaAdsServerConfig): CampaignDataProvider {
  const baseUrl = `https://graph.facebook.com/${config.graphApiVersion}`;
  const accountId = accountPath(config.adAccountId);

  async function request<T>(path: string, params: Record<string, string>): Promise<T> {
    const url = new URL(`${baseUrl}/${path}`);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
    url.searchParams.set("access_token", config.accessToken);
    const response = await fetch(url);
    const body = (await response.json()) as T & { error?: { message?: string } };
    if (!response.ok) throw new Error(body.error?.message ?? `Meta API request failed (${response.status})`);
    return body;
  }

  return {
    channel: "meta",
    async syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]> {
      const body = await request<{ data?: MetaInsightsRow[] }>(`${accountId}/insights`, {
        level: "campaign",
        time_range: JSON.stringify({ since: since.toISOString().slice(0, 10), until: new Date().toISOString().slice(0, 10) }),
        fields: "campaign_id,date_start,spend,impressions,clicks,actions,action_values",
        time_increment: "1",
      });
      return (body.data ?? []).flatMap((row) => {
        if (!row.campaign_id || !row.date_start) return [];
        const conversions = actionValue(row.actions, ["purchase", "lead", "complete_registration"]);
        const revenue = actionValue(row.action_values, ["purchase"]);
        return [{
          campaignId: row.campaign_id,
          providerCampaignId: row.campaign_id,
          channel: "meta" as const,
          observedAt: `${row.date_start}T23:59:59.000Z`,
          spendCents: Math.round(Number(row.spend ?? 0) * 100),
          impressions: Number(row.impressions ?? 0),
          clicks: Number(row.clicks ?? 0),
          conversions,
          revenueCents: Math.round(revenue * 100),
          source: "meta-marketing-api",
        }];
      });
    },
    async readiness(): Promise<CampaignProviderReadiness> {
      try {
        await request<{ id?: string }>(accountId, { fields: "id,name" });
        return { channel: "meta", configured: true, connected: true };
      } catch (error) {
        return { channel: "meta", configured: true, connected: false, lastError: error instanceof Error ? error.message : "Meta authorization failed" };
      }
    },
  };
}
