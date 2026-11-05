// Server-only: Google Ads Keyword Planner historical metrics for a few terms (read-only, no spend).
import type { ResearchRow } from "@/services/keyword-research";

const GATEWAY = "https://connector-gateway.lovable.dev/google_ads/v25";

export type KeywordLookup =
  | { status: "ok"; country: string; currency: string | null; collectedAt: string; rows: ResearchRow[] }
  | { status: "not_connected" | "invalid" | "error"; message: string };

export async function lookupKeywordMetrics(terms: string[], countryRaw: string): Promise<KeywordLookup> {
  const { languageFor, geoFor, parseHistorical } = await import("@/services/keyword-research");
  const country = countryRaw.toUpperCase();
  const lang = languageFor(country);
  const geo = geoFor(country);
  if (!lang || !geo) return { status: "invalid", message: "País ainda não disponível na pesquisa do Google Ads." };
  const { realFetchJson } = await import("@/lib/radar-collect.server");
  const { googleAdsAccount, googleAdsHeaders } = await import("@/services/radar/collectors");
  const env = (n: string) => process.env[n];
  const headers = googleAdsHeaders({ env });
  if (!headers) return { status: "not_connected", message: "O Google Ads não está conectado." };
  try {
    const account = await googleAdsAccount({ env, fetchJson: realFetchJson }, headers);
    if (!account) return { status: "not_connected", message: "O Google Ads não tem conta de anúncios disponível." };
    const body = { language: `languageConstants/${lang}`, geoTargetConstants: [`geoTargetConstants/${geo}`], keywordPlanNetwork: "GOOGLE_SEARCH", keywords: terms.slice(0, 10) };
    const hist = await realFetchJson(`${GATEWAY}/customers/${account.id}:generateKeywordHistoricalMetrics`, { method: "POST", headers, body: JSON.stringify(body) });
    return { status: "ok", country, currency: account.currency, collectedAt: new Date().toISOString(), rows: parseHistorical(hist, terms.slice(0, 10)) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/HTTP 429/.test(msg)) return { status: "error", message: "O Google pediu uma pausa. Tente de novo em 1 minuto." };
    if (/HTTP 40[13]/.test(msg)) return { status: "not_connected", message: "O Google recusou o acesso. A conexão do Google Ads precisa ser refeita." };
    console.error("[google-ads-research] failed", msg.slice(0, 200));
    return { status: "error", message: "O Google Ads não respondeu agora." };
  }
}
