import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { GoogleForecast, ResearchRow } from "@/services/keyword-research";

type Fail = { status: "not_connected" | "forbidden" | "not_found" | "invalid" | "error"; message: string };

const GATEWAY = "https://connector-gateway.lovable.dev/google_ads/v25";

async function googleAdsContext() {
  const { realFetchJson } = await import("@/lib/radar-collect.server");
  const { googleAdsAccount, googleAdsHeaders } = await import("@/services/radar/collectors");
  const env = (n: string) => process.env[n];
  const headers = googleAdsHeaders({ env });
  if (!headers) return null;
  const account = await googleAdsAccount({ env, fetchJson: realFetchJson }, headers);
  if (!account) return null;
  return { headers, account, fetchJson: realFetchJson };
}

function failFrom(e: unknown): Fail {
  const msg = e instanceof Error ? e.message : "falha inesperada";
  if (/HTTP 429/.test(msg)) return { status: "error", message: "O Google pediu uma pausa (muitas consultas seguidas). Tente de novo em 1 minuto." };
  if (/HTTP 40[13]/.test(msg)) return { status: "not_connected", message: "O Google recusou o acesso. A conexão do Google Ads precisa ser refeita." };
  console.error("[google-ads] request failed", msg.slice(0, 300));
  return { status: "error", message: "O Google não respondeu agora. Tente de novo em instantes." };
}

/** Volume per month (OBSERVADO, Google Ads Keyword Planner) for up to 10 terms in one country, plus related ideas. Read-only, no spend. */
export const researchKeywords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ text: z.string().max(2000), country: z.string().length(2) }).parse(d))
  .handler(async ({ data }): Promise<{ status: "ok"; country: string; currency: string | null; collectedAt: string; searched: ResearchRow[]; ideas: ResearchRow[] } | Fail> => {
    const { parseResearchTerms, languageFor, geoFor, parseHistorical, parseIdeas } = await import("@/services/keyword-research");
    const country = data.country.toUpperCase();
    const { terms, error } = parseResearchTerms(data.text);
    if (error) return { status: "invalid", message: error };
    const lang = languageFor(country);
    const geo = geoFor(country);
    if (!lang || !geo) return { status: "invalid", message: "País ainda não disponível na pesquisa." };
    const ctx = await googleAdsContext().catch(() => null);
    if (!ctx) return { status: "not_connected", message: "O Google Ads não está conectado ou não tem conta de anúncios." };
    const common = { language: `languageConstants/${lang}`, geoTargetConstants: [`geoTargetConstants/${geo}`], keywordPlanNetwork: "GOOGLE_SEARCH" };
    try {
      const hist = await ctx.fetchJson(`${GATEWAY}/customers/${ctx.account.id}:generateKeywordHistoricalMetrics`, { method: "POST", headers: ctx.headers, body: JSON.stringify({ ...common, keywords: terms }) });
      const ideas = await ctx.fetchJson(`${GATEWAY}/customers/${ctx.account.id}:generateKeywordIdeas`, { method: "POST", headers: ctx.headers, body: JSON.stringify({ ...common, includeAdultKeywords: false, keywordSeed: { keywords: terms }, pageSize: 100 }) });
      return { status: "ok", country, currency: ctx.account.currency, collectedAt: new Date().toISOString(), searched: parseHistorical(hist, terms), ideas: parseIdeas(ideas, terms) };
    } catch (e) { return failFrom(e); }
  });

/** Google's own forecast (next 30 days) for a Google draft: clicks, cost and average CPC. Not stored; never creates a campaign. */
export const forecastDraftWithGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ draftId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; forecast: GoogleForecast; skippedCountries: string[]; keywords: number } | Fail> => {
    const { data: draft } = await context.supabase.from("campaign_drafts").select("id,project_id,channel,keywords,countries,daily_budget_cents,currency").eq("id", data.draftId).maybeSingle();
    if (!draft) return { status: "not_found", message: "Rascunho não encontrado." };
    if (draft.channel !== "google") return { status: "invalid", message: "A previsão do Google só vale para rascunhos do Google (Pesquisa)." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: draft.project_id });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { buildForecastRequest, parseForecast } = await import("@/services/keyword-research");
    const req = buildForecastRequest({ keywords: draft.keywords ?? [], countries: draft.countries ?? [], dailyBudgetCents: draft.daily_budget_cents, currency: draft.currency, now: new Date() });
    if ("error" in req) return { status: "invalid", message: req.error };
    const ctx = await googleAdsContext().catch(() => null);
    if (!ctx) return { status: "not_connected", message: "O Google Ads não está conectado ou não tem conta de anúncios." };
    try {
      const json = await ctx.fetchJson(`${GATEWAY}/customers/${ctx.account.id}:generateKeywordForecastMetrics`, { method: "POST", headers: ctx.headers, body: JSON.stringify(req.body) });
      const forecast = parseForecast(json, req.currency, req.days);
      if (!forecast) return { status: "error", message: "O Google não devolveu previsão para essas palavras." };
      const kw = (req.body.campaign as { adGroups: Array<{ keywords: unknown[] }> }).adGroups[0]!.keywords.length;
      return { status: "ok", forecast, skippedCountries: req.skippedCountries, keywords: kw };
    } catch (e) { return failFrom(e); }
  });

/** A13b — Procura mensal de 1 termo em cada estado do Brasil (OBSERVADO, Keyword Planner). Somente leitura, sem gasto. */
export const searchBrazilStates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ term: z.string().trim().min(2).max(80) }).parse(d))
  .handler(async ({ data }): Promise<{ status: "ok"; term: string; collectedAt: string; rows: { uf: string; nome: string; volume: number | null }[]; semAlvo: string[] } | Fail> => {
    const { BR_UFS, matchStateGeoIds } = await import("@/services/radar/state-search");
    const { languageFor, parseHistorical } = await import("@/services/keyword-research");
    const term = data.term.toLowerCase();
    const lang = languageFor("BR");
    if (!lang) return { status: "invalid", message: "Idioma do Brasil indisponível." };
    const ctx = await googleAdsContext().catch(() => null);
    if (!ctx) return { status: "not_connected", message: "O Google Ads não está conectado ou não tem conta de anúncios." };
    try {
      const sugs: unknown[] = [];   // o Google recusa listas grandes: 9 nomes por pedido
      for (let i = 0; i < BR_UFS.length; i += 9) sugs.push(...(((await ctx.fetchJson(`${GATEWAY}/geoTargetConstants:suggest`, { method: "POST", headers: ctx.headers, body: JSON.stringify({ locale: "pt", countryCode: "BR", locationNames: { names: BR_UFS.slice(i, i + 9).map((u) => u.nome) } }) })) as { geoTargetConstantSuggestions?: unknown[] } | null)?.geoTargetConstantSuggestions ?? []));
      const ids = matchStateGeoIds({ geoTargetConstantSuggestions: sugs });
      const rows: { uf: string; nome: string; volume: number | null }[] = [];
      const fila = BR_UFS.filter((u) => ids.has(u.uf));
      for (let i = 0; i < fila.length; i += 3) {
        const lote = await Promise.all(fila.slice(i, i + 3).map(async (u) => {
          const hist = await ctx.fetchJson(`${GATEWAY}/customers/${ctx.account.id}:generateKeywordHistoricalMetrics`, { method: "POST", headers: ctx.headers,
            body: JSON.stringify({ language: `languageConstants/${lang}`, geoTargetConstants: [`geoTargetConstants/${ids.get(u.uf)}`], keywordPlanNetwork: "GOOGLE_SEARCH", keywords: [term] }) });
          return { uf: u.uf, nome: u.nome, volume: parseHistorical(hist, [term])[0]?.avgMonthlySearches ?? null };
        }));
        rows.push(...lote);
      }
      return { status: "ok", term, collectedAt: new Date().toISOString(), rows, semAlvo: BR_UFS.filter((u) => !ids.has(u.uf)).map((u) => u.uf) };
    } catch (e) { return failFrom(e); }
  });
