import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";
import { resolveVerifiedSearchConsoleSite, searchConsoleDateRange, parseGa4AccountSummaries, type SearchConsoleSiteEntry } from "@/services/intelligence/first-party-collectors";
import { ProviderEfficiencyCache } from "@/services/intelligence/cache-efficiency";
import { completeGoogleDateRange, googleReadJson, observedNumber } from "./google-read-http.server";

type Identity = { connectionId: string; projectId: string; userId: string };
type GoogleReportRow = { dimensionValues?: Array<{ value?: string | null }>; metricValues?: Array<{ value?: string | null }> };
type SearchConsoleRow = { keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number };
const cache = new ProviderEfficiencyCache();

async function accessibleGa4Properties(token: string) {
  const properties = new Map<string, ReturnType<typeof parseGa4AccountSummaries>[number]>();
  const seen = new Set<string>();
  let pageToken = "";
  for (let page = 0; page < 20; page++) {
    const url = new URL("https://analyticsadmin.googleapis.com/v1beta/accountSummaries");
    url.searchParams.set("pageSize", "200");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const payload = await googleReadJson<Parameters<typeof parseGa4AccountSummaries>[0] & { nextPageToken?: string }>(url.href, token);
    for (const property of parseGa4AccountSummaries(payload)) properties.set(property.propertyId, property);
    pageToken = payload?.nextPageToken ?? "";
    if (!pageToken) return [...properties.values()];
    if (seen.has(pageToken)) throw new Error("google_property_pagination_cycle");
    seen.add(pageToken);
  }
  throw new Error("google_property_inventory_incomplete");
}

export async function runGoogleAnalyticsReport(input: Identity & { propertyId?: string; days?: number; discover?: boolean }) {
  if (input.propertyId && !/^\d{1,30}$/.test(input.propertyId)) throw new Error("google_property_id_invalid");
  // Revalidate project, provider and connection before serving any cached report.
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId, "google-analytics");
  const properties = await accessibleGa4Properties(token);
  if (input.discover || !input.propertyId) return { provider: "google-analytics", status: "selection_required", properties };
  const chosen = properties.find((property) => property.propertyId === input.propertyId);
  if (!chosen) throw new Error("google_property_not_accessible");
  const range = completeGoogleDateRange(input.days ?? 7);
  const key = JSON.stringify([input.userId, input.projectId, input.connectionId, "ga4", chosen.propertyId, range]);
  const result = await cache.runDeduplicated(key, 15 * 60_000, async () => {
    const payload = await googleReadJson<{ rows?: GoogleReportRow[]; rowCount?: number; metadata?: unknown }>(
      `https://analyticsdata.googleapis.com/v1beta/${chosen.resourceName}:runReport`, token, {
        method: "POST", body: JSON.stringify({ dateRanges: [range], dimensions: [{ name: "date" }], metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "keyEvents" }], limit: 90, returnPropertyQuota: true }),
      });
    return {
      provider: "google-analytics", status: "ok", propertyId: chosen.propertyId, range,
      rows: (payload.rows ?? []).map((row) => ({ date: row.dimensionValues?.[0]?.value ?? null, activeUsers: observedNumber(row.metricValues?.[0]?.value), sessions: observedNumber(row.metricValues?.[1]?.value), conversions: observedNumber(row.metricValues?.[2]?.value) })),
      source: "OBSERVADO", metricDefinition: "conversions = keyEvents (GA4)", fetchedAt: new Date().toISOString(),
      pagination: { hasMore: (payload.rowCount ?? 0) > (payload.rows?.length ?? 0) },
    };
  });
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return result;
}

export async function runSearchConsoleReport(input: Identity & { siteUrl?: string; targetUrl?: string; days?: number; discover?: boolean; startRow?: number }) {
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId, "search-console");
  const sites = await googleReadJson<{ siteEntry?: SearchConsoleSiteEntry[] }>("https://searchconsole.googleapis.com/webmasters/v3/sites", token);
  const resolution = resolveVerifiedSearchConsoleSite({ entries: sites.siteEntry ?? [], ...(input.targetUrl ? { targetUrl: input.targetUrl } : {}), ...(!input.discover && input.siteUrl ? { selectedSiteUrl: input.siteUrl } : {}) });
  if (resolution.status !== "selected") return { provider: "search-console", ...resolution };
  if (input.discover) return { provider: "search-console", status: "selection_required", candidates: [resolution.siteUrl], verifiedCount: resolution.verifiedCount };
  const range = searchConsoleDateRange(input.days ?? 7);
  const startRow = input.startRow ?? 0;
  if (!Number.isInteger(startRow) || startRow < 0 || startRow > 50_000) throw new Error("google_report_cursor_invalid");
  const key = JSON.stringify([input.userId, input.projectId, input.connectionId, "gsc", resolution.siteUrl, range, startRow]);
  const result = await cache.runDeduplicated(key, 15 * 60_000, async () => {
    const payload = await googleReadJson<{ rows?: SearchConsoleRow[] }>(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(resolution.siteUrl)}/searchAnalytics/query`, token, {
      method: "POST", body: JSON.stringify({ ...range, dimensions: ["query"], rowLimit: 100, startRow, dataState: "final" }),
    });
    const rows = payload.rows ?? [];
    return { provider: "search-console", status: "ok", siteUrl: resolution.siteUrl, range,
      rows: rows.map((row) => ({ query: row.keys?.[0] ?? null, clicks: observedNumber(row.clicks), impressions: observedNumber(row.impressions), ctr: observedNumber(row.ctr), position: observedNumber(row.position) })),
      source: "OBSERVADO", fetchedAt: new Date().toISOString(),
      pagination: { startRow, rowLimit: 100, nextStartRow: rows.length === 100 && startRow < 50_000 ? startRow + 100 : null, complete: rows.length < 100 },
    };
  });
  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return result;
}
