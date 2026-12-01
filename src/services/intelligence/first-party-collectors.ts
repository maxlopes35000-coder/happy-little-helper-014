/**
 * Camada operacional pura de fontes de primeira parte (Search Console & GA4)
 * e adaptadores externos (Similarweb, Ahrefs, OpenSEO, vidIQ, Mercado Livre, Shopify, Hotmart).
 *
 * Regras:
 * - Nunca inferir ou chutar propriedade do Search Console: listar /sites, excluir siteUnverifiedUser e exigir escolha se houver mais de uma.
 * - GA4 Measurement ID (G-...) serve apenas para envio no navegador; leitura de relatórios requer OAuth ("Read analytics insights").
 * - Conectores em outras superfícies (ex.: ChatGPT) NUNCA valem como credencial da aplicação.
 * - Proibido scraping ou contornar autenticação/paywall/robots/quotas.
 */

export type SearchConsoleSiteEntry = {
  siteUrl: string;
  permissionLevel?: string;
};

export type SearchConsoleSiteResolution =
  | { status: "selected"; siteUrl: string; verifiedCount: number }
  | { status: "selection_required"; candidates: string[]; verifiedCount: number }
  | { status: "no_verified_property"; verifiedCount: number; message: string };

export type SearchConsoleMetricRow = {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type SearchConsoleReport = {
  status: "ok";
  provenance: "OBSERVADO";
  source: "google_search_console";
  siteUrl: string;
  dateRange: { startDate: string; endDate: string };
  totals: { clicks: number; impressions: number; ctr: number; avgPosition: number | null };
  topQueries: SearchConsoleMetricRow[];
  topPages: SearchConsoleMetricRow[];
  pagination: { rowLimit: number; queriesHasMore: boolean; pagesHasMore: boolean };
  fetchedAt: string;
};

export type Ga4ConnectionMode = "oauth_gateway" | "measurement_id_only" | "unconfigured";

export type Ga4PropertySummary = {
  propertyId: string;
  resourceName: string;
  displayName: string;
  accountName: string;
};

export type Ga4ChannelRow = {
  dimension: string;
  sessions: number;
  activeUsers: number;
  eventCount: number;
  conversions: number;
};

export type Ga4Report = {
  status: "ok";
  provenance: "OBSERVADO";
  source: "google_analytics_4";
  propertyId: string;
  propertyName: string;
  dateRange: { startDate: string; endDate: string };
  totals: { sessions: number; activeUsers: number; eventCount: number; conversions: number };
  channels: Ga4ChannelRow[];
  landingPages: Ga4ChannelRow[];
  pagination: { limit: number; channelsHasMore: boolean; landingPagesHasMore: boolean };
  fetchedAt: string;
};

export type ApiFailureClassification = {
  kind: "unauthorized" | "forbidden_access" | "rate_limited" | "provider_error";
  retryable: boolean;
  retryAfterSeconds: number | null;
  userMessage: string;
};

/** Verifica cobertura oficial de uma propriedade do Search Console sobre a URL alvo. */
export function coversSearchConsoleTarget(siteUrl: string, target: URL): boolean {
  if (siteUrl.startsWith("sc-domain:")) {
    const domain = siteUrl.slice("sc-domain:".length).trim().toLowerCase();
    if (!domain) return false;
    const host = target.hostname.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  }
  try {
    const prefix = new URL(siteUrl);
    return target.href.startsWith(prefix.href);
  } catch {
    return false;
  }
}

/**
 * Fluxo obrigatório do Search Console:
 * 1) Excluir siteUnverifiedUser
 * 2) Filtrar propriedades que cobrem a URL alvo (ou listar todas verificadas se targetUrl omitida)
 * 3) Se houver 1: selecionar automaticamente
 * 4) Se houver >1: exigir escolha explícita (selection_required, sem default)
 * 5) Se selectedSiteUrl for informada: aceitar somente se ainda constar como membro exato da lista verificada
 */
export function resolveVerifiedSearchConsoleSite(input: {
  entries: readonly SearchConsoleSiteEntry[];
  targetUrl?: string | null;
  selectedSiteUrl?: string | null;
}): SearchConsoleSiteResolution {
  const verified = input.entries.filter(
    (e) => Boolean(e.siteUrl) && e.permissionLevel !== "siteUnverifiedUser",
  );
  if (verified.length === 0) {
    return {
      status: "no_verified_property",
      verifiedCount: 0,
      message: "Nenhuma propriedade verificada foi retornada pela conta conectada no Google Search Console.",
    };
  }

  let target: URL | null = null;
  if (input.targetUrl) {
    try {
      target = new URL(input.targetUrl);
      if (!["https:", "http:"].includes(target.protocol)) throw new Error("invalid_protocol");
    } catch {
      return { status: "no_verified_property", verifiedCount: verified.length, message: "URL alvo inválida." };
    }
  }

  const matching = target
    ? verified.filter((e) => coversSearchConsoleTarget(e.siteUrl, target))
    : verified;

  const pool = matching;
  if (pool.length === 0) {
    return { status: "no_verified_property", verifiedCount: verified.length, message: "Nenhuma propriedade verificada cobre a URL alvo." };
  }

  if (input.selectedSiteUrl) {
    const exact = pool.find((e) => e.siteUrl === input.selectedSiteUrl);
    if (!exact) {
      return {
        status: "no_verified_property",
        verifiedCount: verified.length,
        message: "A propriedade selecionada não está verificada ou não pertence mais à conta conectada.",
      };
    }
    return { status: "selected", siteUrl: exact.siteUrl, verifiedCount: verified.length };
  }

  const sole = pool[0];
  if (pool.length === 1 && sole) {
    return { status: "selected", siteUrl: sole.siteUrl, verifiedCount: verified.length };
  }

  return {
    status: "selection_required",
    candidates: pool.map((e) => e.siteUrl),
    verifiedCount: verified.length,
  };
}

/** Monta payload paginado e validado para POST /webmasters/v3/sites/{siteUrl}/searchAnalytics/query. */
export function buildSearchConsoleQueryBody(input: {
  startDate: string;
  endDate: string;
  dimension: "query" | "page";
  rowLimit?: number;
  startRow?: number;
}) {
  const rowLimit = Math.max(1, Math.min(250, Math.floor(input.rowLimit ?? 25)));
  const startRow = Math.max(0, Math.floor(input.startRow ?? 0));
  return {
    startDate: input.startDate,
    endDate: input.endDate,
    dimensions: [input.dimension],
    rowLimit,
    startRow,
    dataState: "final" as const,
  };
}

/** Normaliza e deduplica linhas retornadas pelo Search Console. */
export function parseSearchConsoleRows(
  rawRows: ReadonlyArray<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }> | undefined,
): SearchConsoleMetricRow[] {
  const byKey = new Map<string, SearchConsoleMetricRow>();
  for (const row of rawRows ?? []) {
    const key = String(row.keys?.[0] ?? "").trim();
    if (!key) continue;
    const clicks = Number.isFinite(row.clicks) ? Math.max(0, Number(row.clicks)) : 0;
    const impressions = Number.isFinite(row.impressions) ? Math.max(0, Number(row.impressions)) : 0;
    const ctr = Number.isFinite(row.ctr) ? Math.max(0, Math.min(1, Number(row.ctr))) : impressions > 0 ? clicks / impressions : 0;
    const position = Number.isFinite(row.position) ? Math.max(0, Number(row.position)) : 0;
    const prev = byKey.get(key);
    if (!prev || impressions > prev.impressions) {
      byKey.set(key, {
        key,
        clicks,
        impressions,
        ctr: Math.round(ctr * 10000) / 10000,
        position: Math.round(position * 100) / 100,
      });
    }
  }
  return [...byKey.values()].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
}

/** Calcula intervalo completo de dias para Search Console (desconsidera últimos 2 dias incompletos). */
export function searchConsoleDateRange(days: number, now = new Date()): { startDate: string; endDate: string } {
  const safeDays = Math.max(7, Math.min(90, Math.floor(days)));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 2));
  const start = new Date(end.getTime() - (safeDays - 1) * 86_400_000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

/** Detecta se a credencial de GA4 é apenas Measurement ID (envio no navegador) ou token OAuth/gateway (leitura Data API). */
export function detectGa4ConnectionMode(apiKey?: string | null): Ga4ConnectionMode {
  const trimmed = apiKey?.trim() ?? "";
  if (!trimmed) return "unconfigured";
  if (/^G-[A-Z0-9]{6,}$/i.test(trimmed)) return "measurement_id_only";
  return "oauth_gateway";
}

/** Extrai propriedades GA4 do payload do Admin API /admin/v1beta/accountSummaries. */
export function parseGa4AccountSummaries(payload: {
  accountSummaries?: Array<{
    displayName?: string;
    propertySummaries?: Array<{ property?: string; displayName?: string }>;
  }>;
} | null | undefined): Ga4PropertySummary[] {
  const seen = new Set<string>();
  const out: Ga4PropertySummary[] = [];
  for (const acc of payload?.accountSummaries ?? []) {
    const accountName = acc.displayName?.trim() || "Conta GA4";
    for (const prop of acc.propertySummaries ?? []) {
      const resourceName = prop.property?.trim() ?? "";
      const match = /^properties\/(\d+)$/.exec(resourceName);
      if (!match?.[1]) continue;
      const propertyId = match[1];
      if (seen.has(propertyId)) continue;
      seen.add(propertyId);
      out.push({
        propertyId,
        resourceName,
        displayName: prop.displayName?.trim() || `Propriedade ${propertyId}`,
        accountName,
      });
    }
  }
  return out;
}

/** Normaliza linhas de resposta do GA4 Data API (:runReport) com paginação. */
export function parseGa4ReportRows(
  payload: {
    rowCount?: number;
    rows?: Array<{
      dimensionValues?: Array<{ value?: string }>;
      metricValues?: Array<{ value?: string }>;
    }>;
  } | null | undefined,
  opts: { limit: number; offset?: number },
): { rows: Ga4ChannelRow[]; totalRowCount: number; hasMore: boolean; nextOffset: number | null } {
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  const limit = Math.max(1, Math.min(250, Math.floor(opts.limit)));
  const byDim = new Map<string, Ga4ChannelRow>();
  for (const row of payload?.rows ?? []) {
    const dimension = row.dimensionValues?.[0]?.value?.trim() || "(não definido)";
    const num = (i: number) => {
      const v = Number(row.metricValues?.[i]?.value ?? 0);
      return Number.isFinite(v) ? Math.max(0, v) : 0;
    };
    const parsed: Ga4ChannelRow = {
      dimension,
      sessions: num(0),
      activeUsers: num(1),
      eventCount: num(2),
      conversions: num(3),
    };
    const prev = byDim.get(dimension);
    if (!prev || parsed.sessions > prev.sessions) byDim.set(dimension, parsed);
  }
  const rows = [...byDim.values()].sort((a, b) => b.sessions - a.sessions || b.activeUsers - a.activeUsers);
  const totalRowCount = Number.isFinite(payload?.rowCount) ? Math.max(rows.length, Number(payload?.rowCount)) : rows.length;
  const hasMore = offset + rows.length < totalRowCount;
  return {
    rows,
    totalRowCount,
    hasMore,
    nextOffset: hasMore ? offset + rows.length : null,
  };
}

/** Classifica falhas HTTP oficiais (401/403 não-retentável, 429 com Retry-After, 5xx). */
export function classifyHttpApiFailure(status: number, retryAfterHeader?: string | null): ApiFailureClassification {
  if (status === 401) {
    return {
      kind: "unauthorized",
      retryable: false,
      retryAfterSeconds: null,
      userMessage: "Autorização expirada ou inválida. Reautorize a conexão nas configurações de conectores.",
    };
  }
  if (status === 403) {
    return {
      kind: "forbidden_access",
      retryable: false,
      retryAfterSeconds: null,
      userMessage: "Sem permissão de acesso ou propriedade não autorizada para a conta Google conectada (HTTP 403).",
    };
  }
  if (status === 429) {
    const raw = retryAfterHeader?.trim();
    const parsed = raw && /^\d+$/.test(raw) ? Number(raw) : null;
    return {
      kind: "rate_limited",
      retryable: true,
      retryAfterSeconds: parsed != null ? Math.min(3600, Math.max(1, parsed)) : 60,
      userMessage: "Limite temporário de requisições da API atingido (HTTP 429). Aguarde antes de nova coleta.",
    };
  }
  return {
    kind: "provider_error",
    retryable: status >= 500,
    retryAfterSeconds: null,
    userMessage: `O provedor oficial retornou erro HTTP ${status}.`,
  };
}

/**
 * Contrato dos adaptadores externos de inteligência competitiva e marketplaces.
 * Nenhuma chamada é executada sem credencial oficial autorizada na própria aplicação.
 */
export type ExternalProviderAdapter = {
  id: "similarweb" | "ahrefs" | "openseo" | "vidiq" | "ml_tendencias" | "shopify" | "hotmart_mercado";
  name: string;
  authMethod: string;
  requiredEnv: readonly string[];
  knownCost: string;
  cadenceLabel: string;
  quotaLabel: string;
  evidenceLevel: "observado_oficial" | "estimado_terceiro" | "manual_assistido";
  commercialApiAllowed: boolean;
  assistedModeAvailable: boolean;
  externalSurfaceNotice: string;
  guardrail: string;
};

export const EXTERNAL_PROVIDER_ADAPTERS: readonly ExternalProviderAdapter[] = [
  {
    id: "similarweb",
    name: "Similarweb",
    authMethod: "API Key corporativa no servidor (SIMILARWEB_API_KEY)",
    requiredEnv: ["SIMILARWEB_API_KEY"],
    knownCost: "Pago (plano Enterprise/API — valor não configurado)",
    cadenceLabel: "24h (quando autorizado)",
    quotaLabel: "Por créditos de contrato",
    evidenceLevel: "estimado_terceiro",
    commercialApiAllowed: false,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Conectar Similarweb no ChatGPT não concede credencial API a esta aplicação.",
    guardrail: "Estimativa de tráfego externo não comprova vendas nem receita real.",
  },
  {
    id: "ahrefs",
    name: "Ahrefs",
    authMethod: "API v3 Bearer Token no servidor (AHREFS_API_KEY)",
    requiredEnv: ["AHREFS_API_KEY"],
    knownCost: "Pago (API v3 exige plano Enterprise — valor não configurado)",
    cadenceLabel: "24h (quando autorizado)",
    quotaLabel: "Unidades mensais de contrato",
    evidenceLevel: "estimado_terceiro",
    commercialApiAllowed: false,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Conectar Ahrefs no ChatGPT não concede credencial API a esta aplicação.",
    guardrail: "Backlinks e volume estimado não equivalem a conversão ou lucro.",
  },
  {
    id: "openseo",
    name: "OpenSEO",
    authMethod: "Chave de servidor dedicada (OPENSEO_API_KEY)",
    requiredEnv: ["OPENSEO_API_KEY"],
    knownCost: "Desconhecido / depende de provedor oficial",
    cadenceLabel: "24h (quando autorizado)",
    quotaLabel: "Não configurada",
    evidenceLevel: "estimado_terceiro",
    commercialApiAllowed: false,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Conectar OpenSEO no ChatGPT não concede credencial API a esta aplicação.",
    guardrail: "Sem API comercial ativa no app; proibido scraping de SERPs ou paywalls.",
  },
  {
    id: "vidiq",
    name: "vidIQ",
    authMethod: "Sem API comercial aberta (modo assistido manual)",
    requiredEnv: [],
    knownCost: "Sem API pública comercial",
    cadenceLabel: "Sob demanda (manual)",
    quotaLabel: "Não aplicável",
    evidenceLevel: "manual_assistido",
    commercialApiAllowed: false,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Conectar vidIQ no ChatGPT não cria integração oficial na aplicação.",
    guardrail: "Visualizações ou pontuação de vídeo não provam intenção de compra.",
  },
  {
    id: "ml_tendencias",
    name: "Mercado Livre (Tendências)",
    authMethod: "OAuth 2.0 oficial (MERCADOLIVRE_CLIENT_ID / SECRET)",
    requiredEnv: ["MERCADOLIVRE_CLIENT_ID", "MERCADOLIVRE_CLIENT_SECRET"],
    knownCost: "Gratuito dentro da cota oficial de desenvolvedor",
    cadenceLabel: "6h",
    quotaLabel: "Conforme limite da aplicação ML",
    evidenceLevel: "observado_oficial",
    commercialApiAllowed: true,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Coletor pronto para 7 países LATAM; exige credenciais oficiais no servidor do app.",
    guardrail: "Tendência de busca no marketplace indica demanda de pesquisa, não venda fechada.",
  },
  {
    id: "shopify",
    name: "Shopify",
    authMethod: "OAuth / Admin API de loja própria (SHOPIFY_SHOP_DOMAIN / ACCESS_TOKEN)",
    requiredEnv: ["SHOPIFY_SHOP_DOMAIN", "SHOPIFY_ACCESS_TOKEN"],
    knownCost: "Incluso na assinatura da loja própria",
    cadenceLabel: "6h",
    quotaLabel: "Rate limit GraphQL/REST por loja",
    evidenceLevel: "observado_oficial",
    commercialApiAllowed: true,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Somente lojas próprias autorizadas via OAuth/Admin API; nunca coleta lojas de terceiros.",
    guardrail: "Apenas pedidos observados da loja autorizada entram como evidência de venda.",
  },
  {
    id: "hotmart_mercado",
    name: "Hotmart",
    authMethod: "Webhook assinado (vendas próprias) + entrada assistida de mercado",
    requiredEnv: ["HOTMART_WEBHOOK_SECRET"],
    knownCost: "Gratuito para produtor/afiliado (webhooks)",
    cadenceLabel: "Evento em tempo real (webhook) / manual",
    quotaLabel: "Sem cota de polling",
    evidenceLevel: "manual_assistido",
    commercialApiAllowed: false,
    assistedModeAvailable: true,
    externalSurfaceNotice: "Vendas próprias entram por webhook assinado; vitrine/temperatura de terceiros só em modo assistido.",
    guardrail: "Temperatura de vitrine não prova margem líquida nem ROI do anunciante.",
  },
];

export type ExternalAdapterEvaluation = {
  adapter: ExternalProviderAdapter;
  canExecuteInApp: boolean;
  status: "pronto_com_credencial" | "sem_credencial_app" | "somente_assistido";
  missingEnv: string[];
  reason: string;
};

/** Avalia em modo fail-closed se um adaptador externo pode executar dentro do app. */
export function evaluateExternalAdapterState(
  adapter: ExternalProviderAdapter,
  hasEnv: (name: string) => boolean,
): ExternalAdapterEvaluation {
  const missingEnv = adapter.requiredEnv.filter((name) => !hasEnv(name));
  if (!adapter.commercialApiAllowed) {
    return {
      adapter,
      canExecuteInApp: false,
      status: "somente_assistido",
      missingEnv,
      reason: `${adapter.externalSurfaceNotice} Use modo assistido manual com proveniência declarada.`,
    };
  }
  if (missingEnv.length > 0) {
    return {
      adapter,
      canExecuteInApp: false,
      status: "sem_credencial_app",
      missingEnv,
      reason: `Aguardando credencial oficial no servidor: ${missingEnv.join(", ")}.`,
    };
  }
  return {
    adapter,
    canExecuteInApp: true,
    status: "pronto_com_credencial",
    missingEnv: [],
    reason: "Credencial oficial presente no servidor da aplicação.",
  };
}