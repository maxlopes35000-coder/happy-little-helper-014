import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";

type GoogleAdsRow = {
  campaign?: {
    id?: string | number;
    name?: string;
    status?: string;
  };
  metrics?: {
    impressions?: string | number;
    clicks?: string | number;
    costMicros?: string | number;
    conversions?: string | number;
    ctr?: number;
  };
};

async function googleAdsJson<T>(url: string, accessToken: string, body: unknown, loginCustomerId?: string) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
  const normalizedLogin = loginCustomerId?.replace(/-/g, "").trim();
  if (normalizedLogin) headers["login-customer-id"] = normalizedLogin;

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null) as T & {
    error?: { message?: string };
  };
  if (!response.ok) {
    const message = typeof payload?.error?.message === "string"
      ? payload.error.message
      : `google_ads_api_${response.status}`;
    throw new Error(message.slice(0, 180));
  }
  return payload;
}

function customerId(value: string) {
  const normalized = value.replace(/-/g, "").trim();
  if (!/^\d{10}$/.test(normalized)) throw new Error("google_ads_customer_id_invalid");
  return normalized;
}

export async function listGoogleAdsAccessibleCustomers(input: {
  connectionId: string;
  projectId: string;
  userId: string;
  loginCustomerId?: string;
}) {
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const normalizedLogin = input.loginCustomerId?.replace(/-/g, "").trim();
  if (normalizedLogin) headers["login-customer-id"] = normalizedLogin;

  const response = await fetch(
    "https://googleads.googleapis.com/v25/customers:listAccessibleCustomers",
    { headers },
  );
  const payload = await response.json().catch(() => null) as { resourceNames?: string[]; error?: { message?: string } };
  if (!response.ok) {
    const message = typeof payload?.error?.message === "string" ? payload.error.message : `google_ads_api_${response.status}`;
    throw new Error(message.slice(0, 180));
  }

  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    provider: "google-ads",
    customers: (payload.resourceNames ?? [])
      .map((resource) => resource.match(/customers\/(\d+)/)?.[1])
      .filter((id): id is string => Boolean(id)),
    source: "OBSERVADO",
  };
}

export async function runGoogleAdsCampaignReport(input: {
  connectionId: string;
  projectId: string;
  userId: string;
  customerId: string;
  loginCustomerId?: string;
  days?: number;
}) {
  const targetCustomerId = customerId(input.customerId);
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const days = Math.max(1, Math.min(Number(input.days ?? 7), 30));
  const query = `SELECT campaign.id, campaign.name, campaign.status, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr FROM campaign WHERE segments.date DURING LAST_${days}_DAYS ORDER BY campaign.id`;

  const payload = await googleAdsJson<{ results?: GoogleAdsRow[] }>(
    `https://googleads.googleapis.com/v25/customers/${targetCustomerId}/googleAds:search`,
    token,
    { query },
    input.loginCustomerId,
  );

  const rows = (payload.results ?? []).map((row) => ({
    campaignId: String(row.campaign?.id ?? ""),
    campaignName: row.campaign?.name ?? null,
    status: row.campaign?.status ?? null,
    impressions: Number(row.metrics?.impressions ?? 0),
    clicks: Number(row.metrics?.clicks ?? 0),
    cost: Number(row.metrics?.costMicros ?? 0) / 1_000_000,
    conversions: Number(row.metrics?.conversions ?? 0),
    ctr: Number(row.metrics?.ctr ?? 0),
  }));

  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    provider: "google-ads",
    customerId: targetCustomerId,
    days,
    rows,
    source: "OBSERVADO",
  };
}
