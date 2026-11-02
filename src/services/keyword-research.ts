/**
 * Keyword research + Google forecast (pure). Numbers come only from the Google Ads Keyword Planner
 * (historical metrics = OBSERVADO; forecast = PREVISÃO DO GOOGLE). Nothing here invents or converts values.
 */
import { GADS_LANG, GOOGLE_ADS_COUNTRY_LANG, googleAdsGeoId, plannerTrend } from "./radar/collectors";
import { ISO_NUMERIC_TO_ALPHA2 } from "./radar/iso-numeric";

export const RESEARCH_MAX_TERMS = 10;
export const RESEARCH_MAX_TERM_LENGTH = 80;
export const FORECAST_MAX_KEYWORDS = 50;

/** Countries the research screen offers (language is known, so results come in the country's language). */
export const RESEARCH_COUNTRIES = Object.keys(GOOGLE_ADS_COUNTRY_LANG).sort();

export function languageFor(country: string): number | null {
  const lang = GOOGLE_ADS_COUNTRY_LANG[country.toUpperCase()];
  return lang ? GADS_LANG[lang].id : null;
}

export const geoFor = (country: string) => googleAdsGeoId(country, ISO_NUMERIC_TO_ALPHA2);

/** Splits the user's text into unique terms (one per line or comma), trimmed, lower-cased, limited. */
export function parseResearchTerms(input: string): { terms: string[]; error: string | null } {
  const terms = [...new Set(input.split(/[\n,;]+/).map((t) => t.trim().toLowerCase().replace(/\s+/g, " ")).filter(Boolean))];
  if (!terms.length) return { terms: [], error: "Escreva pelo menos uma palavra ou produto." };
  if (terms.length > RESEARCH_MAX_TERMS) return { terms: terms.slice(0, RESEARCH_MAX_TERMS), error: `Use no máximo ${RESEARCH_MAX_TERMS} palavras por pesquisa.` };
  const long = terms.find((t) => t.length > RESEARCH_MAX_TERM_LENGTH);
  if (long) return { terms, error: `"${long.slice(0, 30)}…" é longo demais (máximo ${RESEARCH_MAX_TERM_LENGTH} letras).` };
  return { terms, error: null };
}

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
type RawMonth = { month?: string; year?: string | number; monthlySearches?: string | number };
type RawMetrics = { avgMonthlySearches?: string | number; competition?: string; competitionIndex?: string | number; monthlySearchVolumes?: RawMonth[]; lowTopOfPageBidMicros?: string | number; highTopOfPageBidMicros?: string | number };

export type ResearchRow = {
  term: string;
  avgMonthlySearches: number | null;
  trend: "alta" | "estavel" | "baixa" | null;
  competition: "baixa" | "média" | "alta" | null;
  competitionIndex: number | null;
  lowBid: number | null;
  highBid: number | null;
  months: Array<{ label: string; value: number }>;
};

const COMP: Record<string, ResearchRow["competition"]> = { LOW: "baixa", MEDIUM: "média", HIGH: "alta" };
const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

export function toResearchRow(term: string, m: RawMetrics | undefined): ResearchRow {
  const months = (m?.monthlySearchVolumes ?? [])
    .map((x) => ({ idx: MONTHS.indexOf(String(x.month)), y: Number(x.year), v: num(x.monthlySearches) }))
    .filter((x) => x.idx >= 0 && Number.isFinite(x.y) && x.v != null)
    .sort((a, b) => a.y * 12 + a.idx - (b.y * 12 + b.idx))
    .map((x) => ({ label: `${String(x.idx + 1).padStart(2, "0")}/${String(x.y).slice(2)}`, value: x.v! }));
  const lo = num(m?.lowTopOfPageBidMicros);
  const hi = num(m?.highTopOfPageBidMicros);
  return {
    term, avgMonthlySearches: num(m?.avgMonthlySearches), trend: plannerTrend(m?.monthlySearchVolumes),
    competition: m?.competition ? COMP[m.competition] ?? null : null, competitionIndex: num(m?.competitionIndex),
    lowBid: lo != null ? lo / 1e6 : null, highBid: hi != null ? hi / 1e6 : null, months,
  };
}

/** generateKeywordHistoricalMetrics → one row per searched term (terms Google did not return stay with null volume). */
export function parseHistorical(json: unknown, searched: string[]): ResearchRow[] {
  const results = (json as { results?: Array<{ text?: string; closeVariants?: string[]; keywordMetrics?: RawMetrics }> } | null)?.results ?? [];
  const byTerm = new Map<string, RawMetrics | undefined>();
  for (const r of results) {
    if (!r.text) continue;
    byTerm.set(r.text.toLowerCase(), r.keywordMetrics);
    for (const v of r.closeVariants ?? []) if (!byTerm.has(v.toLowerCase())) byTerm.set(v.toLowerCase(), r.keywordMetrics);
  }
  return searched.map((t) => toResearchRow(t, byTerm.get(t.toLowerCase())));
}

/** generateKeywordIdeas → related ideas with volume, highest first, excluding the searched terms. */
export function parseIdeas(json: unknown, exclude: string[], limit = 30): ResearchRow[] {
  const skip = new Set(exclude.map((t) => t.toLowerCase()));
  const results = (json as { results?: Array<{ text?: string; keywordIdeaMetrics?: RawMetrics }> } | null)?.results ?? [];
  return results
    .filter((r) => r.text && !skip.has(r.text.toLowerCase()) && num(r.keywordIdeaMetrics?.avgMonthlySearches) != null && Number(r.keywordIdeaMetrics!.avgMonthlySearches) > 0)
    .map((r) => toResearchRow(r.text!, r.keywordIdeaMetrics))
    .sort((a, b) => (b.avgMonthlySearches ?? 0) - (a.avgMonthlySearches ?? 0))
    .slice(0, limit);
}

// ───────── Google forecast for a campaign draft

export type ForecastInput = { keywords: string[]; countries: string[]; dailyBudgetCents: number | null; currency: string | null; now: Date };
export type ForecastRequest = { body: Record<string, unknown>; days: number; currency: string; skippedCountries: string[] };

/** Builds the forecast request (next 30 days, maximize clicks within the daily budget). Returns an error message when the draft is not forecastable. */
export function buildForecastRequest(input: ForecastInput): ForecastRequest | { error: string } {
  const keywords = [...new Set(input.keywords.map((k) => k.trim()).filter(Boolean))].slice(0, FORECAST_MAX_KEYWORDS);
  if (!keywords.length) return { error: "Escreva pelo menos uma palavra-chave no anúncio." };
  if (!input.dailyBudgetCents || input.dailyBudgetCents <= 0) return { error: "Defina o orçamento por dia." };
  const currency = (input.currency ?? "").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Defina a moeda do orçamento." };
  const geos: string[] = [];
  const skipped: string[] = [];
  const langs = new Set<number>();
  for (const c of input.countries) {
    const g = geoFor(c);
    if (!g) { skipped.push(c); continue; }
    geos.push(`geoTargetConstants/${g}`);
    const l = languageFor(c);
    if (l) langs.add(l);
  }
  if (!geos.length) return { error: "Escolha pelo menos um país válido." };
  const start = new Date(input.now.getTime() + 86_400_000);
  const end = new Date(start.getTime() + 29 * 86_400_000);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return {
    days: 30, currency, skippedCountries: skipped,
    body: {
      currencyCode: currency,
      forecastPeriod: { startDate: day(start), endDate: day(end) },
      campaign: {
        biddingStrategy: { maximizeClicksBiddingStrategy: { dailyTargetSpendMicros: String(input.dailyBudgetCents * 10_000) } },
        geoTargetConstants: geos,
        ...(langs.size ? { languageConstants: [...langs].map((l) => `languageConstants/${l}`) } : {}),
        adGroups: [{ keywords: keywords.map((text) => ({ text, matchType: "BROAD" })) }],
      },
    },
  };
}

export type GoogleForecast = { clicks: number | null; cost: number | null; averageCpc: number | null; currency: string; days: number };

export function parseForecast(json: unknown, currency: string, days: number): GoogleForecast | null {
  const m = (json as { campaignForecastMetrics?: { clicks?: number | string; costMicros?: string | number; averageCpcMicros?: string | number } } | null)?.campaignForecastMetrics;
  if (!m) return null;
  const clicks = num(m.clicks);
  const cost = num(m.costMicros);
  const cpc = num(m.averageCpcMicros);
  return { clicks: clicks != null ? Math.round(clicks) : null, cost: cost != null ? cost / 1e6 : null, averageCpc: cpc != null ? cpc / 1e6 : null, currency, days };
}
