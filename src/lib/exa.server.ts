/**
 * Adaptador oficial de servidor para Exa AI (https://api.exa.ai/search e /contents).
 * - Lê EXA_API_KEY exclusivamente via process.env["EXA_API_KEY"] dentro de handlers.
 * - Nunca expõe a chave em respostas, logs ou mensagens de erro.
 * - Usa ProviderEfficiencyCache (TTL 15 min + deduplicação em voo) + limite por hora + timeout 15s.
 * - Fail-closed: sem EXA_API_KEY retorna AGUARDANDO CONFIGURAÇÃO DA FONTE e lista provedores de fallback.
 */
import { ProviderEfficiencyCache } from "@/services/intelligence/cache-efficiency";
import {
  EXA_API_BASE_URL,
  EXA_LIMITS,
  EXA_SECRET_NAME,
  EXA_UNCONFIGURED_LABEL,
  buildCreativeIntelligenceFromExa,
  buildExaSearchQuery,
  classifyExaStatus,
  isSafePublicHttpsUrl,
  normalizeExaResults,
  rankExaOpportunitiesTop5,
  redactExaSecret,
  selectProvidersWithFallback,
  type ExaCreativeIntelligence,
  type ExaNormalizedItem,
  type ExaRankedOpportunity,
  type ExaRawResult,
  type ExaResearchMode,
  type ExaSearchRequest,
  type ExaTelemetrySnapshot,
} from "@/services/intelligence/exa-provider";

type ExaApiResponse = {
  results?: ExaRawResult[];
  costDollars?: { total?: number };
  requestId?: string;
};

export type ExaSearchOutcome =
  | {
      ok: true;
      provider: "exa_ai";
      cached: boolean;
      querySent: string;
      fetchedAt: string;
      requestId: string | null;
      costDollars: number | null;
      results: ExaNormalizedItem[];
      top5: ExaRankedOpportunity[];
      creativeIntelligence: ExaCreativeIntelligence | null;
      fallbackUsed: false;
      fallbackProviders: string[];
    }
  | {
      ok: false;
      code: "unconfigured" | "rate_limited" | "invalid_input" | "timeout" | "upstream_error";
      label: string;
      message: string;
      fallbackUsed: true;
      fallbackProviders: string[];
      fallbackReason: string;
    };

export type ExaExtractOutcome =
  | {
      ok: true;
      provider: "exa_ai";
      fetchedAt: string;
      costDollars: number | null;
      results: ExaNormalizedItem[];
    }
  | {
      ok: false;
      code: "unconfigured" | "rate_limited" | "invalid_input" | "timeout" | "upstream_error";
      label: string;
      message: string;
    };

export type ExaTestOutcome = {
  ok: boolean;
  checkedAt: string;
  latencyMs: number;
  status: ExaTelemetrySnapshot;
  message: string;
};

const cache = new ProviderEfficiencyCache();

type RuntimeState = {
  lastTestOk: boolean;
  lastTestAt: string | null;
  lastSuccessAt: string | null;
  realSearchValidated: boolean;
  totalQueries: number;
  queryTimestampsMs: number[];
  reportedCostUsd: number | null;
  recentErrors: Array<{ at: string; message: string }>;
  recentHistory: Array<{ at: string; mode: ExaResearchMode; query: string; resultCount: number; cached: boolean }>;
};

const runtimeState: RuntimeState = {
  lastTestOk: false,
  lastTestAt: null,
  lastSuccessAt: null,
  realSearchValidated: false,
  totalQueries: 0,
  queryTimestampsMs: [],
  reportedCostUsd: null,
  recentErrors: [],
  recentHistory: [],
};

function readApiKey(): string | null {
  const val = process.env[EXA_SECRET_NAME];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

function pruneHourWindow(nowMs: number = Date.now()): number {
  const cutoff = nowMs - 3_600_000;
  runtimeState.queryTimestampsMs = runtimeState.queryTimestampsMs.filter((ts) => ts > cutoff);
  return runtimeState.queryTimestampsMs.length;
}

function recordError(rawMessage: string, secret?: string | null) {
  const message = redactExaSecret(rawMessage, secret);
  runtimeState.recentErrors = [{ at: new Date().toISOString(), message }, ...runtimeState.recentErrors].slice(0, 10);
}

function recordHistory(entry: { mode: ExaResearchMode; query: string; resultCount: number; cached: boolean }) {
  runtimeState.recentHistory = [
    { at: new Date().toISOString(), ...entry },
    ...runtimeState.recentHistory,
  ].slice(0, EXA_LIMITS.maxHistoryItems);
}

export function resetExaRuntimeForTests() {
  cache.invalidate();
  runtimeState.lastTestOk = false;
  runtimeState.lastTestAt = null;
  runtimeState.lastSuccessAt = null;
  runtimeState.realSearchValidated = false;
  runtimeState.totalQueries = 0;
  runtimeState.queryTimestampsMs = [];
  runtimeState.reportedCostUsd = null;
  runtimeState.recentErrors = [];
  runtimeState.recentHistory = [];
}

export function getExaTelemetry(): ExaTelemetrySnapshot {
  const configured = Boolean(readApiKey());
  const queriesInCurrentHour = pruneHourWindow();
  const classified = classifyExaStatus({
    configured,
    lastTestOk: runtimeState.lastTestOk,
    realSearchValidated: runtimeState.realSearchValidated,
    recentErrorCount: runtimeState.recentErrors.length,
    queriesInCurrentHour,
  });
  const plan = selectProvidersWithFallback({
    category: "inteligencia_competitiva",
    exaAvailable: configured && classified.light !== "vermelho",
  });
  return {
    configured,
    secretName: EXA_SECRET_NAME,
    light: classified.light,
    statusCode: classified.statusCode,
    statusLabel: classified.statusLabel,
    lastTestOk: runtimeState.lastTestOk,
    lastTestAt: runtimeState.lastTestAt,
    lastSuccessAt: runtimeState.lastSuccessAt,
    realSearchValidated: runtimeState.realSearchValidated,
    totalQueries: runtimeState.totalQueries,
    queriesInCurrentHour,
    maxQueriesPerHour: EXA_LIMITS.maxQueriesPerHour,
    reportedCostUsd: runtimeState.reportedCostUsd,
    recentErrors: runtimeState.recentErrors,
    recentHistory: runtimeState.recentHistory,
    knownLimits: [
      `Cache compartilhado: ${EXA_LIMITS.cacheTtlMs / 60_000} minutos com deduplicação em voo`,
      `Teto de proteção local: ${EXA_LIMITS.maxQueriesPerHour} consultas/hora e até ${EXA_LIMITS.maxResultsPerQuery} resultados/consulta`,
      `Timeout por requisição: ${EXA_LIMITS.timeoutMs / 1000}s; URLs privadas/locais bloqueadas`,
    ],
    fallbackProviders: plan.fallbacks,
  };
}

async function postExaJson(
  path: "/search" | "/contents",
  payload: Record<string, unknown>,
  apiKey: string,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: true; data: ExaApiResponse; requestId: string | null } | { ok: false; code: "timeout" | "upstream_error"; message: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EXA_LIMITS.timeoutMs);
  try {
    const res = await fetcher(`${EXA_API_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const requestId = res.headers.get("x-request-id");
    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      const detail = redactExaSecret(bodyText || `HTTP ${res.status}`, apiKey);
      const msg =
        res.status === 401 || res.status === 403
          ? `Autenticação recusada pela Exa (HTTP ${res.status}). Verifique EXA_API_KEY.`
          : res.status === 429
            ? "Limite de requisições da Exa atingido (HTTP 429). Aguarde antes de consultar novamente."
            : `Exa retornou HTTP ${res.status}: ${detail}`;
      return { ok: false, code: "upstream_error", message: msg };
    }
    const data = (await res.json()) as ExaApiResponse;
    if (!data || !Array.isArray(data.results)) {
      return { ok: false, code: "upstream_error", message: "Resposta inesperada da API Exa (campo results ausente)." };
    }
    return { ok: true, data, requestId: requestId ?? data.requestId ?? null };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { ok: false, code: "timeout", message: `Tempo limite excedido (${EXA_LIMITS.timeoutMs / 1000}s) ao consultar a Exa.` };
    }
    return {
      ok: false,
      code: "upstream_error",
      message: redactExaSecret(err instanceof Error ? err.message : "Falha de rede ao consultar a Exa.", apiKey),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function testExaConnection(fetcher: typeof fetch = fetch): Promise<ExaTestOutcome> {
  const started = Date.now();
  const checkedAt = new Date(started).toISOString();
  const apiKey = readApiKey();
  if (!apiKey) {
    runtimeState.lastTestOk = false;
    runtimeState.lastTestAt = checkedAt;
    return {
      ok: false,
      checkedAt,
      latencyMs: Date.now() - started,
      status: getExaTelemetry(),
      message: `${EXA_UNCONFIGURED_LABEL}: defina a variável de ambiente ${EXA_SECRET_NAME} no servidor para habilitar a Exa AI.`,
    };
  }

  const res = await postExaJson(
    "/search",
    { query: "digital product market research", type: "fast", numResults: 1, contents: { highlights: true } },
    apiKey,
    fetcher,
  );
  runtimeState.lastTestAt = checkedAt;

  if (!res.ok) {
    runtimeState.lastTestOk = false;
    recordError(res.message, apiKey);
    return {
      ok: false,
      checkedAt,
      latencyMs: Date.now() - started,
      status: getExaTelemetry(),
      message: res.message,
    };
  }

  runtimeState.lastTestOk = true;
  runtimeState.lastSuccessAt = checkedAt;
  runtimeState.totalQueries += 1;
  runtimeState.queryTimestampsMs.push(Date.now());
  if (typeof res.data.costDollars?.total === "number" && Number.isFinite(res.data.costDollars.total)) {
    runtimeState.reportedCostUsd = Number(((runtimeState.reportedCostUsd ?? 0) + res.data.costDollars.total).toFixed(6));
  }

  return {
    ok: true,
    checkedAt,
    latencyMs: Date.now() - started,
    status: getExaTelemetry(),
    message: `Conexão autenticada com a Exa AI (${res.data.results?.length ?? 0} resultado(s) de teste). Execute uma pesquisa real para validação completa.`,
  };
}

export async function searchExa(input: ExaSearchRequest, fetcher: typeof fetch = fetch): Promise<ExaSearchOutcome> {
  const fallback = selectProvidersWithFallback({ category: "inteligencia_competitiva", exaAvailable: false });
  const apiKey = readApiKey();
  if (!apiKey) {
    return {
      ok: false,
      code: "unconfigured",
      label: EXA_UNCONFIGURED_LABEL,
      message: `${EXA_UNCONFIGURED_LABEL}. Configure ${EXA_SECRET_NAME} no servidor. As fontes existentes do Radar e da Produtora continuam operando normalmente.`,
      fallbackUsed: true,
      fallbackProviders: fallback.fallbacks,
      fallbackReason: fallback.reason,
    };
  }

  const querySent = buildExaSearchQuery(input);
  if (querySent.length < 3) {
    return {
      ok: false,
      code: "invalid_input",
      label: "CONSULTA INVÁLIDA",
      message: "Informe pelo menos 3 caracteres para pesquisar na Exa AI.",
      fallbackUsed: true,
      fallbackProviders: fallback.fallbacks,
      fallbackReason: "Consulta vazia ou curta demais.",
    };
  }

  const numResults = Math.max(1, Math.min(EXA_LIMITS.maxResultsPerQuery, Math.floor(input.numResults ?? EXA_LIMITS.defaultResultsPerQuery)));
  const cacheKey = `exa:search:${input.mode}:${numResults}:${querySent.toLowerCase()}:${(input.includeDomains ?? []).join(",")}:${(input.excludeDomains ?? []).join(",")}:${input.startPublishedDate ?? ""}`;

  if (input.forceRefresh) cache.invalidate(cacheKey);

  const cachedHit = cache.get<ExaSearchOutcome & { ok: true }>(cacheKey);
  if (cachedHit) {
    recordHistory({ mode: input.mode, query: input.query.trim() || querySent, resultCount: cachedHit.results.length, cached: true });
    return { ...cachedHit, cached: true };
  }

  if (pruneHourWindow() >= EXA_LIMITS.maxQueriesPerHour) {
    return {
      ok: false,
      code: "rate_limited",
      label: "LIMITE DE PROTEÇÃO ATINGIDO",
      message: `Teto local de ${EXA_LIMITS.maxQueriesPerHour} consultas/hora atingido para controlar custos. Usando fallback das fontes locais.`,
      fallbackUsed: true,
      fallbackProviders: fallback.fallbacks,
      fallbackReason: "Controle de orçamento/taxa da Exa ativo.",
    };
  }

  const payload: Record<string, unknown> = {
    query: querySent,
    type: "auto",
    numResults,
    contents: { highlights: true },
  };
  if (input.includeDomains?.length) payload.includeDomains = input.includeDomains.slice(0, 10);
  if (input.excludeDomains?.length) payload.excludeDomains = input.excludeDomains.slice(0, 10);
  if (input.startPublishedDate && /^\d{4}-\d{2}-\d{2}/.test(input.startPublishedDate)) {
    payload.startPublishedDate = input.startPublishedDate;
  }

  const outcome = await cache.runDeduplicated<ExaSearchOutcome>(cacheKey, EXA_LIMITS.cacheTtlMs, async () => {
    const res = await postExaJson("/search", payload, apiKey, fetcher);
    if (!res.ok) {
      recordError(res.message, apiKey);
      const fb = selectProvidersWithFallback({
        category: "inteligencia_competitiva",
        exaAvailable: false,
        failedProviderIds: ["exa_ai"],
      });
      return {
        ok: false,
        code: res.code,
        label: "FALLBACK AUTOMÁTICO ATIVO",
        message: res.message,
        fallbackUsed: true,
        fallbackProviders: fb.fallbacks,
        fallbackReason: fb.reason,
      };
    }

    const fetchedAt = new Date().toISOString();
    const results = normalizeExaResults(res.data.results ?? [], fetchedAt);
    const top5 = rankExaOpportunitiesTop5(results, input, fetchedAt);
    const creativeIntelligence =
      input.mode === "criativos" || input.mode === "produtora"
        ? buildCreativeIntelligenceFromExa(results, input.niche || input.query)
        : null;
    const costDollars =
      typeof res.data.costDollars?.total === "number" && Number.isFinite(res.data.costDollars.total)
        ? res.data.costDollars.total
        : null;

    runtimeState.lastTestOk = true;
    runtimeState.lastSuccessAt = fetchedAt;
    runtimeState.realSearchValidated = results.length > 0;
    runtimeState.totalQueries += 1;
    runtimeState.queryTimestampsMs.push(Date.now());
    if (costDollars !== null) {
      runtimeState.reportedCostUsd = Number(((runtimeState.reportedCostUsd ?? 0) + costDollars).toFixed(6));
    }
    recordHistory({ mode: input.mode, query: input.query.trim() || querySent, resultCount: results.length, cached: false });

    return {
      ok: true,
      provider: "exa_ai",
      cached: false,
      querySent,
      fetchedAt,
      requestId: res.requestId,
      costDollars,
      results,
      top5,
      creativeIntelligence,
      fallbackUsed: false,
      fallbackProviders: fallback.fallbacks,
    };
  });

  if (!outcome.ok) cache.invalidate(cacheKey);
  return outcome;
}

export async function extractExaContents(urls: readonly string[], fetcher: typeof fetch = fetch): Promise<ExaExtractOutcome> {
  const apiKey = readApiKey();
  if (!apiKey) {
    return {
      ok: false,
      code: "unconfigured",
      label: EXA_UNCONFIGURED_LABEL,
      message: `${EXA_UNCONFIGURED_LABEL}. Configure ${EXA_SECRET_NAME} no servidor para extrair conteúdo de páginas públicas.`,
    };
  }

  const safeUrls = Array.from(new Set(urls.map((u) => u.trim()).filter(isSafePublicHttpsUrl))).slice(0, EXA_LIMITS.maxUrlsPerExtract);
  if (!safeUrls.length) {
    return {
      ok: false,
      code: "invalid_input",
      label: "URL INVÁLIDA",
      message: "Informe pelo menos uma URL pública HTTPS válida (endereços locais ou privados são bloqueados).",
    };
  }

  if (pruneHourWindow() >= EXA_LIMITS.maxQueriesPerHour) {
    return {
      ok: false,
      code: "rate_limited",
      label: "LIMITE DE PROTEÇÃO ATINGIDO",
      message: `Teto local de ${EXA_LIMITS.maxQueriesPerHour} consultas/hora atingido.`,
    };
  }

  const res = await postExaJson(
    "/contents",
    { urls: safeUrls, highlights: true, summary: true },
    apiKey,
    fetcher,
  );
  if (!res.ok) {
    recordError(res.message, apiKey);
    return { ok: false, code: res.code, label: "ERRO NA EXTRAÇÃO", message: res.message };
  }

  const fetchedAt = new Date().toISOString();
  const results = normalizeExaResults(res.data.results ?? [], fetchedAt);
  const costDollars =
    typeof res.data.costDollars?.total === "number" && Number.isFinite(res.data.costDollars.total)
      ? res.data.costDollars.total
      : null;

  runtimeState.lastTestOk = true;
  runtimeState.lastSuccessAt = fetchedAt;
  runtimeState.totalQueries += 1;
  runtimeState.queryTimestampsMs.push(Date.now());
  if (costDollars !== null) {
    runtimeState.reportedCostUsd = Number(((runtimeState.reportedCostUsd ?? 0) + costDollars).toFixed(6));
  }

  return { ok: true, provider: "exa_ai", fetchedAt, costDollars, results };
}