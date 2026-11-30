/**
 * Coletores server-side de primeira parte (Google Search Console & GA4) via Lovable Connector Gateway.
 * Nunca loga nem retorna credenciais; aplica cache TTL + deduplicação em voo + respeito a 403/429.
 */
import { getServerPublicSiteOrigin } from "@/config/public-site-url";
import { ProviderEfficiencyCache } from "@/services/intelligence/cache-efficiency";
import {
  EXTERNAL_PROVIDER_ADAPTERS,
  buildSearchConsoleQueryBody,
  classifyHttpApiFailure,
  detectGa4ConnectionMode,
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

const GSC_GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";
const GA4_GATEWAY = "https://connector-gateway.lovable.dev/google_analytics";
const CACHE_TTL_MS = 15 * 60_000;
const FETCH_TIMEOUT_MS = 12_000;

const firstPartyCache = new ProviderEfficiencyCache<unknown>();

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
    mode: "oauth_gateway" | "unconfigured";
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
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function readFirstPartyStatus(): FirstPartyOverviewStatus {
  const lovableKey = Boolean(process.env["LOVABLE_API_KEY"]?.trim());
  const gscKey = Boolean(process.env["GOOGLE_SEARCH_CONSOLE_API_KEY"]?.trim());
  const ga4Mode = detectGa4ConnectionMode(process.env["GOOGLE_ANALYTICS_API_KEY"]);

  return {
    searchConsole: {
      configured: lovableKey && gscKey,
      mode: lovableKey && gscKey ? "oauth_gateway" : "unconfigured",
      note:
        lovableKey && gscKey
          ? "Conector OAuth vinculado no servidor. Clique em consultar para validar propriedades verificadas e buscar métricas reais."
          : "Google Search Console ainda não está conectado no servidor do projeto.",
    },
    ga4: {
      configured: ga4Mode === "oauth_gateway" && lovableKey,
      mode: ga4Mode,
      note:
        ga4Mode === "measurement_id_only"
          ? "Conectado apenas para envio de eventos no navegador (Measurement ID). Para ler relatórios GA4 no servidor, conecte Google Analytics no modo Read analytics insights (OAuth)."
          : ga4Mode === "oauth_gateway" && lovableKey
            ? "Conector OAuth vinculado no servidor. Pronto para consultar propriedades e relatórios GA4."
            : "Google Analytics 4 (leitura de relatórios) não conectado no servidor.",
    },
    externalAdapters: EXTERNAL_PROVIDER_ADAPTERS.map((adapter) =>
      evaluateExternalAdapterState(adapter, (envName) => Boolean(process.env[envName]?.trim())),
    ),
    publicOrigin: getServerPublicSiteOrigin(),
    checkedAt: new Date().toISOString(),
  };
}

/** Consulta Google Search Console seguindo estritamente GET /sites -> validação de propriedade -> searchAnalytics/query. */
export async function collectSearchConsoleSnapshot(input: {
  targetUrl?: string | null;
  selectedSiteUrl?: string | null;
  days?: number;
  rowLimit?: number;
  forceRefresh?: boolean;
}): Promise<SearchConsoleResult> {
  const lovableKey = process.env["LOVABLE_API_KEY"]?.trim();
  const gscKey = process.env["GOOGLE_SEARCH_CONSOLE_API_KEY"]?.trim();
  if (!lovableKey || !gscKey) {
    return {
      status: "not_connected",
      message: "Google Search Console não está conectado neste projeto. Conecte via painel de conectores da Lovable.",
    };
  }

  const days = Math.max(7, Math.min(90, Math.floor(input.days ?? 28)));
  const rowLimit = Math.max(5, Math.min(50, Math.floor(input.rowLimit ?? 15)));
  const targetUrl = input.targetUrl?.trim() || `${getServerPublicSiteOrigin()}/`;
  const cacheKey = `gsc:${targetUrl}:${input.selectedSiteUrl ?? "auto"}:${days}:${rowLimit}`;

  if (input.forceRefresh) firstPartyCache.invalidate(cacheKey);

  const { value } = await firstPartyCache.getOrLoad(cacheKey, CACHE_TTL_MS, async () => {
    const headers = {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": gscKey,
    };

    const sitesRes = await fetchWithTimeout(`${GSC_GATEWAY}/webmasters/v3/sites`, { method: "GET", headers });
    if (!sitesRes.ok) {
      const fail = classifyHttpApiFailure(sitesRes.status, sitesRes.headers.get("Retry-After"));
      return { status: "error", message: fail.userMessage, retryAfterSeconds: fail.retryAfterSeconds } satisfies SearchConsoleResult;
    }

    const sitesPayload = (await sitesRes.json()) as { siteEntry?: SearchConsoleSiteEntry[] };
    const resolution = resolveVerifiedSearchConsoleSite({
      entries: sitesPayload.siteEntry ?? [],
      targetUrl,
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
    const queryUrl = `${GSC_GATEWAY}/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`;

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

  return value as SearchConsoleResult;
}

/** Consulta GA4 Data API via gateway quando houver conexão OAuth "Read analytics insights". */
export async function collectGa4Snapshot(input: {
  selectedPropertyId?: string | null;
  days?: number;
  limit?: number;
  forceRefresh?: boolean;
}): Promise<Ga4Result> {
  const lovableKey = process.env["LOVABLE_API_KEY"]?.trim();
  const gaKey = process.env["GOOGLE_ANALYTICS_API_KEY"]?.trim();
  const mode = detectGa4ConnectionMode(gaKey);

  if (mode === "unconfigured" || !lovableKey) {
    return {
      status: "not_connected",
      mode,
      message: "Google Analytics 4 não está conectado para leitura de relatórios no servidor.",
    };
  }
  if (mode === "measurement_id_only") {
    return {
      status: "awaiting_oauth",
      mode,
      message: "A conexão atual de Google Analytics é apenas Measurement ID (envio no navegador). Para coletar sessões, usuários, canais e conversões no servidor, conecte Google Analytics no modo Read analytics insights (OAuth).",
    };
  }

  const days = Math.max(7, Math.min(90, Math.floor(input.days ?? 28)));
  const limit = Math.max(5, Math.min(50, Math.floor(input.limit ?? 15)));
  const cacheKey = `ga4:${input.selectedPropertyId ?? "auto"}:${days}:${limit}`;
  if (input.forceRefresh) firstPartyCache.invalidate(cacheKey);

  const { value } = await firstPartyCache.getOrLoad(cacheKey, CACHE_TTL_MS, async () => {
    const headers = {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": gaKey!,
    };

    const accRes = await fetchWithTimeout(`${GA4_GATEWAY}/admin/v1beta/accountSummaries`, { method: "GET", headers });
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
    const reportUrl = `${GA4_GATEWAY}/v1beta/properties/${encodeURIComponent(chosen!.propertyId)}:runReport`;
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

  return value as Ga4Result;
}