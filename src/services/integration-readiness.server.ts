import { createConfiguredAdsProviders } from "@/services/ads-command-runtime.server";
import { OAUTH_PROVIDERS, type OAuthProviderId } from "@/services/integration-accounts.server";
import { decideConnectSetup, googleRedirectVerdict, type ConnectSetup } from "@/services/connect-setup";
import { CARD_PROVIDER } from "@/services/inbound-webhooks";
import { isValidMeasurementId } from "@/services/analytics-tracking";
import { shopifyPlan, verifyShopify } from "@/services/shopify-connection.server";

/** Providers the platform already reaches through its own Lovable connection (no per-project login). */
const PLATFORM_CONNECTIONS: Record<string, { env: string; usedIn: { label: string; to: string }[] }> = {
  "google-ads": { env: "GOOGLE_ADS_API_KEY", usedIn: [{ label: "Pesquisa de demanda", to: "/demand-finder" }, { label: "Radar (Demanda de busca)", to: "/radar?aba=fontes" }, { label: "Previsão em Criar campanha", to: "/criar-campanha" }] },
  "search-console": { env: "GOOGLE_SEARCH_CONSOLE_API_KEY", usedIn: [{ label: "Meus sites (Buscas no Google)", to: "/meus-sites" }] },
};

const CHECK_CACHE_MS = 10 * 60_000;
const platformCache = new Map<string, { at: number; value: "verificado" | "nao_verificado" | "falhou" }>();
const redirectCache = new Map<string, { at: number; value: "aceito" | "recusado" | "desconhecido" }>();

async function verifyPlatformConnection(env: string): Promise<"verificado" | "nao_verificado" | "falhou"> {
  const hit = platformCache.get(env);
  if (hit && Date.now() - hit.at < CHECK_CACHE_MS) return hit.value;
  const lovable = process.env.LOVABLE_API_KEY?.trim();
  const key = process.env[env]?.trim();
  let value: "verificado" | "nao_verificado" | "falhou" = "nao_verificado";
  if (lovable && key) {
    try {
      const res = await fetch("https://connector-gateway.lovable.dev/api/v1/verify_credentials", {
        method: "POST",
        headers: { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key },
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) {
        const body = (await res.json().catch(() => ({}))) as { outcome?: string };
        value = body.outcome === "verified" ? "verificado" : body.outcome === "failed" ? "falhou" : "nao_verificado";
      } else {
        console.error(`verify_credentials failed [${res.status}] for ${env}`);
        value = res.status === 401 || res.status === 403 ? "falhou" : "nao_verificado";
      }
    } catch {
      value = "nao_verificado";
    }
  }
  platformCache.set(env, { at: Date.now(), value });
  return value;
}

/** Asks Google (without signing anyone in) whether it accepts this return address for the app's client id. */
async function checkGoogleRedirect(clientId: string, redirectUri: string): Promise<"aceito" | "recusado" | "desconhecido"> {
  const cacheKey = `${clientId}|${redirectUri}`;
  const hit = redirectCache.get(cacheKey);
  if (hit && Date.now() - hit.at < CHECK_CACHE_MS) return hit.value;
  let value: "aceito" | "recusado" | "desconhecido" = "desconhecido";
  try {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid");
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8_000) });
    value = googleRedirectVerdict(res.url, (await res.text()).slice(0, 200_000));
  } catch {
    value = "desconhecido";
  }
  redirectCache.set(cacheKey, { at: Date.now(), value });
  return value;
}
import { checkCampaignProviderReadiness } from "@/services/campaign-data-provider";
import { paymentProviderReadiness } from "@/services/payment-runtime.server";
import { INTEGRATIONS, type IntegrationStatus } from "@/config/integrations";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type IntegrationReadiness = {
  id: string;
  name: string;
  status: IntegrationStatus;
  checkedAt: string;
  auth: string;
  capabilities: readonly string[];
  source: string;
  reason?: string | undefined;
  lastError?: string | undefined;
  syncStatus?: string | undefined;
  lastSyncAt?: string | undefined;
  scopes?: readonly string[] | undefined;
  connectionId?: string | undefined;
  providerAccountId?: string | undefined;
  accountName?: string | undefined;
  /** Whether "Conectar" can work now and, if not, what is missing. */
  setup?: ConnectSetup | undefined;
};

function safeReason(input: unknown): string | undefined {
  if (!(input instanceof Error)) return undefined;
  const message = input.message
    .replace(/bearer\s+[A-Za-z0-9._-]+/gi, "credencial")
    .replace(/access[_ -]?token[=: ]+[^\s,;]+/gi, "credencial")
    .replace(/secret[=: ]+[^\s,;]+/gi, "segredo");
  return message.slice(0, 240);
}

function envConfigured(names: string[]) {
  return names.every((name) => Boolean(process.env[name]?.trim()));
}

/**
 * Fontes que a própria plataforma alcança com a chave dela. O usuário não cola nada:
 * o cartão fica conectado no login, mas só depois de uma leitura externa real responder.
 */
type PlatformSource = { id: string; env: string; probe: (key: string) => Promise<boolean> };

const PLATFORM_PROBE_TTL_MS = 60 * 60_000;
const platformProbeCache = new Map<string, { at: number; ok: boolean }>();

async function probeHttp(url: string, init: RequestInit): Promise<boolean> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(12_000) });
    return response.ok;
  } catch {
    return false;
  }
}

const PLATFORM_SOURCES: PlatformSource[] = [
  {
    id: "exa",
    env: "EXA_API_KEY",
    probe: (key) =>
      probeHttp("https://api.exa.ai/search", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": key },
        body: JSON.stringify({ query: "ninja promax", numResults: 1, type: "fast" }),
      }),
  },
  {
    id: "ninja-ai",
    env: "OPENAI_API_KEY",
    probe: (key) => probeHttp("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${key}` } }),
  },
];


export async function getIntegrationReadiness(projectId?: string, options: { origin?: string } = {}): Promise<IntegrationReadiness[]> {
  const checkedAt = new Date().toISOString();
  const results = new Map<string, IntegrationReadiness>();

  for (const item of INTEGRATIONS) {
    results.set(item.id, {
      id: item.id,
      name: item.name,
      status: item.status === "soon" ? "soon" : "not_connected",
      checkedAt,
      auth: item.auth,
      capabilities: item.capabilities,
      source: "registry",
    });
  }

  const ads = await checkCampaignProviderReadiness(createConfiguredAdsProviders());
  for (const result of ads) {
    const id = result.channel === "meta" ? "meta-ads" : result.channel === "google" ? "google-ads" : "tiktok-ads";
    results.set(id, {
      ...results.get(id)!,
      status: result.connected ? "connected" : result.configured ? "configured" : "not_connected",
      source: "ads-provider-readiness",
      reason: safeReason(result.lastError),
      lastError: safeReason(result.lastError),
    });
  }

  const payments = await paymentProviderReadiness();
  for (const result of payments) {
    const id = result.provider === "mercado_pago" ? "mercado-pago" : result.provider;
    const current = results.get(id);
    if (!current) continue;
    results.set(id, {
      ...current,
      status: result.verified ? "connected" : result.registered ? "error" : "not_connected",
      source: "payment-provider-readiness",
      reason: result.verified ? undefined : result.registered ? "Verificação do provider falhou." : "Credenciais do servidor não configuradas.",
    });
  }

  const staticCredentialChecks: Array<[string, string[]]> = [
    ["woocommerce", ["WOOCOMMERCE_URL", "WOOCOMMERCE_CONSUMER_KEY", "WOOCOMMERCE_CONSUMER_SECRET"]],
    ["hotmart", ["HOTMART_CLIENT_ID", "HOTMART_CLIENT_SECRET"]],
    ["kiwify", ["KIWIFY_API_KEY"]],
  ];
  for (const [id, names] of staticCredentialChecks) {
    const current = results.get(id);
    if (current && envConfigured(names)) {
      results.set(id, { ...current, status: "configured", source: "server-environment", reason: "Credenciais presentes; verificação externa ainda não implementada." });
    }
  }

  for (const source of PLATFORM_SOURCES) {
    const current = results.get(source.id);
    if (!current) continue;
    const key = process.env[source.env]?.trim();
    if (!key) {
      results.set(source.id, {
        ...current,
        status: "not_connected",
        source: "server-environment",
        reason: `A plataforma ainda não tem ${source.env} configurada.`,
      });
      continue;
    }
    const cached = platformProbeCache.get(source.id);
    let ok: boolean;
    if (cached && Date.now() - cached.at < PLATFORM_PROBE_TTL_MS) {
      ok = cached.ok;
    } else {
      ok = await source.probe(key);
      platformProbeCache.set(source.id, { at: Date.now(), ok });
    }
    results.set(source.id, {
      ...current,
      status: ok ? "connected" : "error",
      source: "platform-probe",
      accountName: "Chave da plataforma",
      reason: ok ? undefined : "A chave existe, mas a verificação externa falhou agora. Confira crédito, cota ou bloqueio do provedor.",
      lastError: ok ? undefined : "verificação externa recusada",
    });
  }

  const connectionsResult = projectId
    ? await supabaseAdmin
      .from("integration_connections")
      .select("id,provider_id,provider_account_id,account_name,status,scopes,sync_status,last_sync_at,last_error,updated_at")
      .eq("project_id", projectId)
      .order("updated_at", { ascending: false })
    : { data: [], error: null };
  if (!connectionsResult.error) {
    const seenProviders = new Set<string>();
    for (const connection of connectionsResult.data ?? []) {
      const providerId = String(connection.provider_id);
      if (seenProviders.has(providerId)) continue;
      seenProviders.add(providerId);
      const id = providerId;
      const current = results.get(id);
      if (!current) continue;
      results.set(id, {
        ...current,
        status: connection.status === "connected" ? "connected" : connection.status === "expired" ? "error" : current.status,
        source: "integration-connections",
        reason: connection.last_error ? safeReason(new Error(String(connection.last_error))) : current.reason,
        lastError: connection.last_error ? safeReason(new Error(String(connection.last_error))) : current.lastError,
        syncStatus: connection.sync_status,
        connectionId: String(connection.id),
        providerAccountId: String(connection.provider_account_id ?? ""),
        accountName: typeof connection.account_name === "string" ? connection.account_name : undefined,
        lastSyncAt: connection.last_sync_at ?? undefined,
        scopes: Array.isArray(connection.scopes) ? connection.scopes : undefined,
      });
    }
  }

  // Inbound webhooks: "connected" only after a real (non-test) signed delivery arrived.
  if (projectId) {
    const [{ data: endpoints }, { data: realEvents }] = await Promise.all([
      supabaseAdmin.from("inbound_webhook_endpoints").select("provider").eq("project_id", projectId).eq("active", true),
      supabaseAdmin.from("inbound_webhook_events").select("provider, received_at").eq("project_id", projectId).eq("is_test", false).order("received_at", { ascending: false }).limit(100),
    ]);
    for (const [cardId, provider] of Object.entries(CARD_PROVIDER)) {
      const current = results.get(cardId);
      if (!current || current.status === "connected") continue;
      const hasEndpoint = (endpoints ?? []).some((e) => e.provider === provider);
      const lastReal = (realEvents ?? []).find((e) => e.provider === provider);
      if (hasEndpoint && lastReal) {
        results.set(cardId, { ...current, status: "connected", source: "inbound-webhook", lastSyncAt: lastReal.received_at, syncStatus: "AVISO REAL RECEBIDO", reason: undefined });
      } else if (hasEndpoint) {
        results.set(cardId, { ...current, status: "configured", source: "inbound-webhook", reason: "URL do webhook criada. Aguardando o primeiro aviso real da plataforma (o evento de teste não conta)." });
      }
    }
  }

  // Shopify (NP-INT-044): pasted keys, connected only after the store answers a real request.
  const shopify = results.get("shopify");
  if (shopify && shopify.status !== "connected") {
    const plan = shopifyPlan();
    if (plan.kind === "missing") {
      if (plan.invalidDomain) {
        results.set("shopify", { ...shopify, status: "error", source: "server-environment", reason: "O endereço da loja precisa ser o .myshopify.com (por exemplo minhaloja.myshopify.com), não o domínio próprio." });
      }
    } else {
      const verdict = await verifyShopify(plan);
      results.set("shopify", {
        ...shopify,
        status: verdict.status,
        source: "shopify-check",
        accountName: verdict.shopName ?? plan.domain,
        reason: verdict.reason,
        lastError: verdict.status === "error" ? verdict.reason : undefined,
      });
    }
  }

  // Google Analytics visit counting (Measurement ID): Google offers no external check of the id.
  const buildId = String(import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY ?? "").trim();
  const measurementId = isValidMeasurementId(buildId) ? buildId : (process.env.GOOGLE_ANALYTICS_API_KEY?.trim() ?? "");
  const ga = results.get("google-analytics");
  if (ga && ga.status !== "connected" && isValidMeasurementId(measurementId)) {
    results.set("google-analytics", {
      ...ga,
      status: "configured",
      source: "platform-connector",
      accountName: "Contagem de visitas (site publicado)",
      reason: "Contagem de visitas ligada no site publicado. O Google não oferece teste externo do código de medição: confira em Google Analytics → Relatórios → Tempo real. Ler relatórios aqui dentro exige a conexão de leitura (ainda não ligada).",
    });
  }

  // Decide, per card, whether "Conectar" can work right now and what is missing otherwise.
  const redirectUri = options.origin ? new URL("/api/integrations/oauth/callback", options.origin).toString() : "";
  const googleClientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
  const googleNeeded = INTEGRATIONS.some((item) => {
    const flow = OAUTH_PROVIDERS[item.id as OAuthProviderId];
    return item.status !== "soon" && flow?.clientIdEnv === "GOOGLE_OAUTH_CLIENT_ID" && !PLATFORM_CONNECTIONS[item.id];
  });
  const googleRedirect = googleNeeded && googleClientId && redirectUri ? await checkGoogleRedirect(googleClientId, redirectUri) : "desconhecido";

  for (const item of INTEGRATIONS) {
    const current = results.get(item.id);
    if (!current) continue;
    const flow = OAUTH_PROVIDERS[item.id as OAuthProviderId];
    const platformDef = PLATFORM_CONNECTIONS[item.id];
    const platformPresent = Boolean(platformDef && process.env[platformDef.env]?.trim());
    const platformVerified = platformPresent ? await verifyPlatformConnection(platformDef!.env) : "nao_verificado";
    const setup = decideConnectSetup({
      auth: item.auth,
      soon: item.status === "soon",
      flowExists: Boolean(flow),
      missingKeys: flow ? [flow.clientIdEnv, flow.clientSecretEnv].filter((name) => !process.env[name]?.trim()) : [],
      platform: platformDef ? { present: platformPresent, verified: platformVerified, usedIn: platformDef.usedIn } : undefined,
      redirectCheck: flow?.clientIdEnv === "GOOGLE_OAUTH_CLIENT_ID" ? googleRedirect : "desconhecido",
      redirectUri,
    });
    const next: IntegrationReadiness = { ...current, setup };
    if (setup.kind === "plataforma" && current.status !== "connected") {
      next.status = setup.verified === "verificado" ? "connected" : setup.verified === "falhou" ? "error" : "configured";
      next.source = "platform-connector";
      next.accountName = "Conexão da plataforma";
      next.reason = setup.verified === "verificado" ? undefined : setup.verified === "falhou" ? "A conexão da plataforma foi recusada pelo provedor; quem criou a conexão precisa reconectá-la." : "A conexão da plataforma existe, mas a verificação não respondeu agora.";
    }
    results.set(item.id, next);
  }

  return [...results.values()];
}
