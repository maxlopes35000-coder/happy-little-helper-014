/**
 * Coletores server-side de primeira parte (Google Search Console & GA4) via Lovable Connector Gateway.
 * Nunca loga nem retorna credenciais; aplica cache TTL + deduplicação em voo + respeito a 403/429.
 */
import { getServerPublicSiteOrigin } from "@/config/public-site-url";
import { ProviderEfficiencyCache } from "@/services/intelligence/cache-efficiency";
import { getStoredAccessToken, listIntegrationConnections } from "@/services/integration-accounts.server";
import {
  EXTERNAL_PROVIDER_ADAPTERS,
  buildSearchConsoleQueryBody,
  classifyHttpApiFailure,
  evaluateExternalAdapterState,
  parseGa4AccountSummaries,
  parseGa4ReportRows,
  parseSearchConsoleRows,
  resolveVerifiedSearchConsoleSite,
  searchConsoleDateRange,
  type ExternalAdapterEvaluation,
  type Ga4ConnectionMode,
  type Ga4PropertySummary,
  type Ga4Report,
  type SearchConsoleReport,
  type SearchConsoleSiteEntry,
} from "@/services/intelligence/first-party-collectors";

const GSC_API = "https://www.googleapis.com/webmasters/v3";
const GA4_ADMIN_API = "https://analyticsadmin.googleapis.com/v1beta";
const GA4_DATA_API = "https://analyticsdata.googleapis.com/v1beta";
const CACHE_TTL_MS = 15 * 60_000;
const FETCH_TIMEOUT_MS = 12_000;

const firstPartyCache = new ProviderEfficiencyCache();

export type SearchConsoleResult =
  | SearchConsoleReport
  | { status: "selection_required"; candidates: string[]; verifiedCount: number }
  | { status: "not_connected" | "no_verified_property" | "error"; message: string; retryAfterSeconds?: number | null };

export type Ga4Result =
  | Ga4Report
  | { status: "selection_required"; properties: Ga4PropertySummary[] }
  | { status: "not_connected" | "awaiting_oauth" | "no_properties" | "error"; mode: Ga4ConnectionMode; message: string; retryAfterSeconds?: number | null };

export type FirstPartyOverviewStatus = {
  searchConsole: {
    configured: boolean;
    mode: "oauth_direct" | "unconfigured";
    note: string;
  };
  ga4: {
    configured: boolean;
    mode: Ga4ConnectionMode;
    note: string;
  };
  externalAdapters: ExternalAdapterEvaluation[];
  publicOrigin: string;
  checkedAt: string;
};

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, redirect: "manual", signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function readFirstPartyStatus(projectId: string, userId: string): Promise<FirstPartyOverviewStatus> {
  let connections: Array<{ id: string; provider_id: string; status: string }> = [];
  try {
    connections = await listIntegrationConnections(projectId, userId) as Array<{ id: string; provider_id: string; status: string }>;
  } catch {
    // Falha de leitura/permissão nunca é tratada como conexão ativa.
  }
  const gsc = connections.find((item) => item.provider_id === "search-console" && item.status === "connected");
  const ga4 = connections.find((item) => item.provider_id === "google-analytics" && item.status === "connected");
  const measurementIdOnly = /^G-[A-Z0-9]{6,}$/i.test(process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID?.trim() ?? "");
  const ga4Mode: Ga4ConnectionMode = ga4 ? "oauth_direct" : measurementIdOnly ? "measurement_id_only" : "unconfigured";

  return {
    searchConsole: {
      configured: Boolean(gsc),
      mode: gsc ? "oauth_direct" : "unconfigured",
      note: gsc
        ? "OAuth direto ativo. Consultas usam a API oficial do Google Search Console e o token protegido no cofre da plataforma."
        : "Google Search Console não conectado neste projeto. Autorize a conta Google na Central de Conexões.",
    },
    ga4: {
      configured: Boolean(ga4),
      mode: ga4Mode,
      note: ga4Mode === "measurement_id_only"
        ? "Measurement ID configurado apenas para envio de eventos no site. Para leitura de relatórios, autorize Google Analytics por OAuth."
        : ga4
          ? "OAuth direto ativo. Relatórios usam a API oficial do Google Analytics Data e o token protegido no cofre."
          : "Google Analytics 4 (leitura de relatórios) não conectado neste projeto.",
    },
    externalAdapters: EXTERNAL_PROVIDER_ADAPTERS.map((adapter) =>
      evaluateExternalAdapterState(adapter, (envName) => Boolean(process.env[envName]?.trim())),
    ),
    publicOrigin: getServerPublicSiteOrigin(),
    checkedAt: new Date().toISOString(),
  };
}

/** Consulta Google Search Console oficial seguindo estritamente GET /sites -> validação de propriedade -> searchAnalytics/query. */
export async function collectSearchConsoleSnapshot(input: {
  projectId: string;
  userId: string;
  targetUrl?: string | null;
  selectedSiteUrl?: string | null;
  days?: number;
  rowLimit?: number;
  forceRefresh?: boolean;
}): Promise<SearchConsoleResult> {
  let connection: { id: string } | undefined;
  try {
    const connections = await listIntegrationConnections(input.projectId, input.userId) as Array<{ id: string; provider_id: string; status: string }>;
    connection = connections.find((item) => item.provider_id === "search-console" && item.status === "connected");
  } catch {
    return { status: "not_connected", message: "Não foi possível validar a conexão Google deste projeto. Verifique sua permissão e tente novamente." };
  }
  if (!connection) return { status: "not_connected", message: "Google Search Console não conectado. Autorize a conta na Central de Conexões." };
  let accessToken: string;
  try {
    accessToken = await getStoredAccessToken(connection.id, input.projectId, input.userId, "search-console");
  } catch {
    return { status: "not_connected", message: "A autorização do Search Console expirou ou não está pronta. Reconecte a conta Google na Central de Conexões." };
  }

  const days = Math.max(7, Math.min(90, Math.floor(input.days ?? 28)));
  const rowLimit = Math.max(5, Math.min(50, Math.floor(input.rowLimit ?? 15)));
  const targetUrl = input.targetUrl?.trim() || undefined;
  const cacheKey = `gsc:${input.projectId}:${connection.id}:${targetUrl ?? "all"}:${input.selectedSiteUrl ?? "auto"}:${days}:${rowLimit}`;

  if (input.forceRefresh) firstPartyCache.invalidate(cacheKey);

  return firstPartyCache.runDeduplicated<SearchConsoleResult>(cacheKey, CACHE_TTL_MS, async () => {
    const headers = { Authorization: `Bearer ${accessToken}` };

    const sitesRes = await fetchWithTimeout(`${GSC_API}/sites`, { method: "GET", headers });
    if (!sitesRes.ok) {
      const fail = classifyHttpApiFailure(sitesRes.status, sitesRes.headers.get("Retry-After"));
      return { status: "error", message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies SearchConsoleResult;
    }

    const sitesPayload = (await sitesRes.json()) as { siteEntry?: SearchConsoleSiteEntry[] };
    const resolution = resolveVerifiedSearchConsoleSite({
      entries: sitesPayload.siteEntry ?? [],
      ...(targetUrl ? { targetUrl } : {}),
      selectedSiteUrl: input.selectedSiteUrl ?? null,
    });

    if (resolution.status === "no_verified_property") {
      return { status: "no_verified_property", message: resolution.message } satisfies SearchConsoleResult;
    }
    if (resolution.status === "selection_required") {
      return {
        status: "selection_required",
        candidates: resolution.candidates,
        verifiedCount: resolution.verifiedCount,
      } satisfies SearchConsoleResult;
    }

    const dateRange = searchConsoleDateRange(days);
    const encodedSite = encodeURIComponent(resolution.siteUrl);
    const queryUrl = `${GSC_API}/sites/${encodedSite}/searchAnalytics/query`;

    const [qRes, pRes] = await Promise.all([
      fetchWithTimeout(queryUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(buildSearchConsoleQueryBody({ ...dateRange, dimension: "query", rowLimit: rowLimit + 1, startRow: 0 })),
      }),
      fetchWithTimeout(queryUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(buildSearchConsoleQueryBody({ ...dateRange, dimension: "page", rowLimit: rowLimit + 1, startRow: 0 })),
      }),
    ]);

    if (!qRes.ok) {
      const fail = classifyHttpApiFailure(qRes.status, qRes.headers.get("Retry-After"));
      return { status: "error", message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies SearchConsoleResult;
    }
    if (!pRes.ok) {
      const fail = classifyHttpApiFailure(pRes.status, pRes.headers.get("Retry-After"));
      return { status: "error", message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies SearchConsoleResult;
    }

    const qJson = (await qRes.json()) as { rows?: Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }> };
    const pJson = (await pRes.json()) as { rows?: Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }> };

    const rawQueries = parseSearchConsoleRows(qJson.rows);
    const rawPages = parseSearchConsoleRows(pJson.rows);
    const topQueries = rawQueries.slice(0, rowLimit);
    const topPages = rawPages.slice(0, rowLimit);

    const totalClicks = topPages.reduce((acc, r) => acc + r.clicks, 0);
    const totalImpressions = topPages.reduce((acc, r) => acc + r.impressions, 0);
    const weightedPos = topPages.reduce((acc, r) => acc + r.position * r.impressions, 0);

    return {
      status: "ok",
      provenance: "OBSERVADO",
      source: "google_search_console",
      siteUrl: resolution.siteUrl,
      dateRange,
      totals: {
        clicks: totalClicks,
        impressions: totalImpressions,
        ctr: totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 10000) / 10000 : 0,
        avgPosition: totalImpressions > 0 ? Math.round((weightedPos / totalImpressions) * 100) / 100 : null,
      },
      topQueries,
      topPages,
      pagination: {
        rowLimit,
        queriesHasMore: rawQueries.length > rowLimit,
        pagesHasMore: rawPages.length > rowLimit,
      },
      fetchedAt: new Date().toISOString(),
    } satisfies SearchConsoleResult;
  });
}

/** Consulta GA4 Data API oficial com token OAuth armazenado no cofre "Read analytics insights". */
export async function collectGa4Snapshot(input: {
  projectId: string;
  userId: string;
  selectedPropertyId?: string | null;
  days?: number;
  limit?: number;
  forceRefresh?: boolean;
}): Promise<Ga4Result> {
  const measurementIdOnly = /^G-[A-Z0-9]{6,}$/i.test(process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID?.trim() ?? "");
  let connection: { id: string } | undefined;
  try {
    const connections = await listIntegrationConnections(input.projectId, input.userId) as Array<{ id: string; provider_id: string; status: string }>;
    connection = connections.find((item) => item.provider_id === "google-analytics" && item.status === "connected");
  } catch {
    return { status: "not_connected", mode: "unconfigured", message: "Não foi possível validar a conexão Google deste projeto. Verifique sua permissão e tente novamente." };
  }
  const mode: Ga4ConnectionMode = connection ? "oauth_direct" : measurementIdOnly ? "measurement_id_only" : "unconfigured";
  if (!connection && mode !== "measurement_id_only") {
    return { status: "not_connected", mode, message: "Google Analytics 4 não está conectado para leitura de relatórios neste projeto." };
  }
  if (mode === "measurement_id_only") {
    return {
      status: "awaiting_oauth",
      mode,
      message: "A conexão atual de Google Analytics é apenas Measurement ID (envio no navegador). Para ler relatórios, conecte Google Analytics por OAuth na Central de Conexões.",
    };
  }

  let accessToken: string;
  try {
    accessToken = await getStoredAccessToken(connection!.id, input.projectId, input.userId, "google-analytics");
  } catch {
    return { status: "not_connected", mode, message: "A autorização do Google Analytics expirou ou não está pronta. Reconecte a conta Google na Central de Conexões." };
  }

  const days = Math.max(7, Math.min(90, Math.floor(input.days ?? 28)));
  const limit = Math.max(5, Math.min(50, Math.floor(input.limit ?? 15)));
  const cacheKey = `ga4:${input.projectId}:${connection!.id}:${input.selectedPropertyId ?? "auto"}:${days}:${limit}`;
  if (input.forceRefresh) firstPartyCache.invalidate(cacheKey);

  return firstPartyCache.runDeduplicated<Ga4Result>(cacheKey, CACHE_TTL_MS, async () => {
    const headers = { Authorization: `Bearer ${accessToken}` };

    const accRes = await fetchWithTimeout(`${GA4_ADMIN_API}/accountSummaries`, { method: "GET", headers });
    if (!accRes.ok) {
      const fail = classifyHttpApiFailure(accRes.status, accRes.headers.get("Retry-After"));
      return { status: "error", mode, message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies Ga4Result;
    }

    const properties = parseGa4AccountSummaries(await accRes.json());
    if (properties.length === 0) {
      return { status: "no_properties", mode, message: "Nenhuma propriedade GA4 acessível foi encontrada na conta autorizada." } satisfies Ga4Result;
    }

    let chosen: Ga4PropertySummary | undefined;
    if (input.selectedPropertyId) {
      chosen = properties.find((p) => p.propertyId === input.selectedPropertyId);
      if (!chosen) {
        return { status: "error", mode, message: "Propriedade GA4 selecionada não consta mais na conta conectada." } satisfies Ga4Result;
      }
    } else if (properties.length === 1) {
      chosen = properties[0];
    } else {
      return { status: "selection_required", properties } satisfies Ga4Result;
    }

    const startDate = `${days}daysAgo`;
    const endDate = "today";
    const reportUrl = `${GA4_DATA_API}/properties/${encodeURIComponent(chosen!.propertyId)}:runReport`;
    const metrics = [{ name: "sessions" }, { name: "activeUsers" }, { name: "eventCount" }, { name: "conversions" }];

    const [chRes, lpRes] = await Promise.all([
      fetchWithTimeout(reportUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ dateRanges: [{ startDate, endDate }], dimensions: [{ name: "sessionDefaultChannelGroup" }], metrics, limit }),
      }),
      fetchWithTimeout(reportUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ dateRanges: [{ startDate, endDate }], dimensions: [{ name: "landingPagePlusQueryString" }], metrics, limit }),
      }),
    ]);

    if (!chRes.ok) {
      const fail = classifyHttpApiFailure(chRes.status, chRes.headers.get("Retry-After"));
      return { status: "error", mode, message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies Ga4Result;
    }
    if (!lpRes.ok) {
      const fail = classifyHttpApiFailure(lpRes.status, lpRes.headers.get("Retry-After"));
      return { status: "error", mode, message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies Ga4Result;
    }

    const channels = parseGa4ReportRows(await chRes.json(), { limit, offset: 0 });
    const landingPages = parseGa4ReportRows(await lpRes.json(), { limit, offset: 0 });

    return {
      status: "ok",
      provenance: "OBSERVADO",
      source: "google_analytics_4",
      propertyId: chosen!.propertyId,
      propertyName: chosen!.displayName,
      dateRange: { startDate, endDate },
      totals: {
        sessions: channels.rows.reduce((a, r) => a + r.sessions, 0),
        activeUsers: channels.rows.reduce((a, r) => a + r.activeUsers, 0),
        eventCount: channels.rows.reduce((a, r) => a + r.eventCount, 0),
        conversions: channels.rows.reduce((a, r) => a + r.conversions, 0),
      },
      channels: channels.rows,
      landingPages: landingPages.rows,
      pagination: {
        limit,
        channelsHasMore: channels.hasMore,
        landingPagesHasMore: landingPages.hasMore,
      },
      fetchedAt: new Date().toISOString(),
    } satisfies Ga4Result;
  });
}