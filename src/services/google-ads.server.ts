import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";
import { completeGoogleDateRange, googleReadJson, observedNumber } from "./google-read-http.server";

type Identity = { connectionId: string; projectId: string; userId: string; loginCustomerId?: string };
type GoogleAdsRow = { campaign?: { id?: string | number; name?: string; status?: string }; metrics?: { impressions?: string | number; clicks?: string | number; costMicros?: string | number; conversions?: string | number; ctr?: number } };
const BASE = "https://googleads.googleapis.com/v25";
function customerId(value: string) {
  const normalized = value.replace(/-/g, "").trim();
  if (!/^\d{10}$/.test(normalized)) throw new Error("google_ads_customer_id_invalid");
  return normalized;
}
function adsHeaders(loginCustomerId?: string) {
  const developerToken = process.env["GOOGLE_ADS_DEVELOPER_TOKEN"]?.trim();
  if (!developerToken) throw new Error("google_ads_developer_token_missing");
  return { "developer-token": developerToken, ...(loginCustomerId ? { "login-customer-id": customerId(loginCustomerId) } : {}) };
}
export async function listGoogleAdsAccessibleCustomers(input: Identity) {
  const headers = adsHeaders(input.loginCustomerId);
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId, "google-ads");
  const payload = await googleReadJson<{ resourceNames?: string[] }>(`${BASE}/customers:listAccessibleCustomers`, token, { headers });
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return { provider: "google-ads", customers: (payload.resourceNames ?? []).flatMap((resource) => { const id = /^customers\/(\d{10})$/.exec(resource)?.[1]; return id ? [id] : []; }), source: "OBSERVADO" };
}
export async function runGoogleAdsCampaignReport(input: Identity & { customerId: string; days?: number; pageToken?: string }) {
  const target = customerId(input.customerId);
  const headers = adsHeaders(input.loginCustomerId);
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId, "google-ads");
  const url = `${BASE}/customers/${target}/googleAds:search`;
  // Google validates the selected account, including manager access; never assume list order is identity.
  const identity = await googleReadJson<{ results?: Array<{ customer?: { id?: string; currencyCode?: string; timeZone?: string } }> }>(url, token, { method: "POST", headers, body: JSON.stringify({ query: "SELECT customer.id, customer.currency_code, customer.time_zone FROM customer LIMIT 1" }) });
  const customer = identity.results?.[0]?.customer;
  if (String(customer?.id ?? "") !== target) throw new Error("google_ads_account_identity_unverified");
  const range = completeGoogleDateRange(input.days ?? 7, 30);
  const query = `SELECT campaign.id, campaign.name, campaign.status, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr FROM campaign WHERE segments.date BETWEEN '${range.startDate}' AND '${range.endDate}' ORDER BY campaign.id`;
  const payload = await googleReadJson<{ results?: GoogleAdsRow[]; nextPageToken?: string }>(url, token, { method: "POST", headers, body: JSON.stringify({ query, ...(input.pageToken ? { pageToken: input.pageToken } : {}) }) });
  const rows = (payload.results ?? []).map((row) => {
    const costMicros = observedNumber(row.metrics?.costMicros);
    return { campaignId: String(row.campaign?.id ?? ""), campaignName: row.campaign?.name ?? null, status: row.campaign?.status ?? null, impressions: observedNumber(row.metrics?.impressions), clicks: observedNumber(row.metrics?.clicks), cost: costMicros === null ? null : costMicros / 1_000_000, conversions: observedNumber(row.metrics?.conversions), ctr: observedNumber(row.metrics?.ctr) };
  });
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return { provider: "google-ads", customerId: target, days: Math.round((Date.parse(range.endDate) - Date.parse(range.startDate)) / 86_400_000) + 1, range, currency: customer?.currencyCode ?? null, timeZone: customer?.timeZone ?? null, rows, pagination: { nextPageToken: payload.nextPageToken ?? null, complete: !payload.nextPageToken }, source: "OBSERVADO", fetchedAt: new Date().toISOString() };
}
