import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";

type MetaInsight = {
  campaign_id?: string;
  campaign_name?: string;
  impressions?: string;
  clicks?: string;
  spend?: string;
  ctr?: string;
  actions?: Array<{ action_type?: string; value?: string }>;
};

async function metaGet<T>(url: string, accessToken: string): Promise<T> {
  const target = new URL(url);
  target.searchParams.set("access_token", accessToken);
  const response = await fetch(target.toString(), { headers: { Accept: "application/json" } });
  const payload = await response.json().catch(() => null) as T & { error?: { message?: string } };
  if (!response.ok || payload?.error) {
    throw new Error((payload?.error?.message ?? `meta_graph_api_${response.status}`).slice(0, 180));
  }
  return payload;
}

function normalizeAdAccountId(value: string) {
  const id = value.trim().replace(/^act_/i, "");
  if (!/^\d{5,32}$/.test(id)) throw new Error("meta_ad_account_id_invalid");
  return id;
}

function purchases(actions?: MetaInsight["actions"]) {
  return (actions ?? [])
    .filter((a) => a.action_type === "purchase" || a.action_type === "omni_purchase")
    .reduce((sum, a) => sum + Number(a.value ?? 0), 0);
}

export async function listMetaAdAccounts(input: {
  connectionId: string; projectId: string; userId: string;
}) {
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const payload = await metaGet<{ data?: Array<{ id?: string; name?: string; account_status?: number; currency?: string; timezone_name?: string }> }>(
    "https://graph.facebook.com/v25.0/me/adaccounts?fields=id,name,account_status,currency,timezone_name&limit=100",
    token,
  );
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    provider: "meta-ads",
    accounts: (payload.data ?? []).map((a) => ({
      id: a.id ?? "", name: a.name ?? null, status: a.account_status ?? null,
      currency: a.currency ?? null, timezone: a.timezone_name ?? null,
    })),
    source: "OBSERVADO",
  };
}

export async function runMetaAdsCampaignReport(input: {
  connectionId: string; projectId: string; userId: string; adAccountId: string; days?: number;
}) {
  const account = normalizeAdAccountId(input.adAccountId);
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const days = Math.max(1, Math.min(Number(input.days ?? 7), 30));
  const until = new Date();
  const since = new Date(until.getTime() - days * 86400000);
  const url = new URL(`https://graph.facebook.com/v25.0/act_${account}/insights`);
  url.searchParams.set("fields", "campaign_id,campaign_name,impressions,clicks,spend,ctr,actions");
  url.searchParams.set("level", "campaign");
  url.searchParams.set("time_range", JSON.stringify({
    since: since.toISOString().slice(0, 10), until: until.toISOString().slice(0, 10),
  }));
  url.searchParams.set("limit", "500");
  const payload = await metaGet<{ data?: MetaInsight[] }>(url.toString(), token);
  const rows = (payload.data ?? []).map((row) => ({
    campaignId: row.campaign_id ?? "",
    campaignName: row.campaign_name ?? null,
    impressions: Number(row.impressions ?? 0),
    clicks: Number(row.clicks ?? 0),
    spend: Number(row.spend ?? 0),
    ctr: Number(row.ctr ?? 0),
    purchases: purchases(row.actions),
  }));
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return { provider: "meta-ads", adAccountId: `act_${account}`, days, rows, source: "OBSERVADO" };
}
