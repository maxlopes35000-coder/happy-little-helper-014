/**
 * Radar collectors (pure orchestration + parsers). Network access is injected (`fetchJson`) so every collector
 * is tested with recorded responses. Only official APIs and legitimate public data — no scraping.
 * Each row carries a natural_key so running a collector twice never duplicates data.
 */

import { ISO_NUMERIC_TO_ALPHA2 } from "./iso-numeric";
import { bcbSgsRecentUrl, ibgeSidraUrl, parseBcbSgs, parseIbgeSidra } from "./public-data-adapters";
export type SignalRow = {
  signal_type: "oferta" | "busca" | "video" | "best_seller" | "venda_propria" | "anuncio" | "interesse" | "contexto";
  country_code: string | null;
  category: string | null;
  term: string;
  trend: "alta" | "estavel" | "baixa" | null;
  value: number | null;
  unit: string | null;
  window_label: string | null;
  collected_at: string;
  confidence: "alta" | "media" | "baixa";
  methodology: string;
  source_type: "observado" | "manual" | "estimado";
  source_url: string | null;
  natural_key: string;
};

export type DateRow = {
  country_code: string;
  date: string;
  name: string;
  local_name: string | null;
  kind: "feriado" | "comercial";
  collected_at: string;
  natural_key: string;
};

export type CollectorOutput = {
  signals: SignalRow[]; dates: DateRow[]; quotaUsed: number; partialErrors: string[]; calls: number;
  /** Position to continue from on the next step, or null when the whole cycle is done. */
  nextOffset: number | null;
};

/** A slice of a collector's task list. Scheduled runs use small steps (the scheduler cancels long calls); manual runs do everything. */
export type Step = { offset: number; size: number };
export const FULL_RUN: Step = { offset: 0, size: Number.POSITIVE_INFINITY };
export const STEP_SIZE: Record<string, number> = { nager_feriados: 5, banco_mundial: 2, wikimedia_interesse: 3, youtube_populares: 10, ml_tendencias: 7, google_trends_rss: 5, google_ads_planejador: 1, gdelt_news: 1, ibge_sidra_populacao: 1, bcb_sgs_contexto: 1 };

const emptyOutput = (): CollectorOutput => ({ signals: [], dates: [], quotaUsed: 0, partialErrors: [], calls: 0, nextOffset: null });

/** Runs tasks[offset, offset+size) in order; returns where to continue. */
async function runSlice<T>(tasks: T[], step: Step, run: (task: T, indexInSlice: number) => Promise<boolean | void>): Promise<number | null> {
  const end = Math.min(tasks.length, step.offset + step.size);
  for (let i = step.offset; i < end; i++) {
    const stop = await run(tasks[i]!, i - step.offset);
    if (stop === true) return null;
  }
  return end >= tasks.length ? null : end;
}

/** Returns parsed JSON, or null for "no content / not found" (204/404). Throws RadarFetchError otherwise. */
/** `as: "text"` returns the raw body (used for official RSS/XML feeds). */
export type FetchJson = (url: string, init?: { headers?: Record<string, string>; method?: "GET" | "POST"; body?: string; as?: "json" | "text" }) => Promise<unknown | null>;

export class RadarFetchError extends Error {
  constructor(message: string, readonly status: number | null, readonly reason: string | null = null) { super(message); }
}

export type CollectorContext = {
  fetchJson: FetchJson;
  now: Date;
  /** ISO2 codes present in radar_countries (rows for unknown codes are dropped, never guessed). */
  validCountries: Set<string>;
  env: (name: string) => string | undefined;
  /** Pause between calls to the same host (polite use of free APIs). Tests pass a no-op. */
  sleep?: (ms: number) => Promise<void>;
};

const pause = (ctx: CollectorContext, ms: number) => (ctx.sleep ? ctx.sleep(ms) : new Promise<void>((r) => setTimeout(r, ms)));

/** Markets the owner sells to first; keeps each run small (quota + request limits). */
export const PRIORITY_COUNTRIES = ["BR", "PT", "US", "MX", "ES", "AR", "CO", "CL", "PE", "FR", "DE", "GB", "IT", "CA", "JP", "IN", "AU", "ZA", "AO", "MZ"] as const;

export const WIKIMEDIA_USER_AGENT = "NinjaPromaxRadar/1.0 (radar de mercado; contato pelo app)";

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

// ───────────────────────── Nager.Date (feriados)

type NagerHoliday = { date?: string; localName?: string; name?: string; countryCode?: string; global?: boolean; types?: string[] };

export function parseNagerHolidays(json: unknown, collectedAt: string, valid: Set<string>): DateRow[] {
  if (!Array.isArray(json)) return [];
  const out: DateRow[] = [];
  for (const h of json as NagerHoliday[]) {
    const cc = h.countryCode?.toUpperCase();
    if (!cc || !valid.has(cc) || !h.date || !/^\d{4}-\d{2}-\d{2}$/.test(h.date) || !h.name) continue;
    if (h.global === false) continue; // regional holidays are not national dates
    out.push({ country_code: cc, date: h.date, name: h.name, local_name: h.localName ?? null, kind: "feriado", collected_at: collectedAt, natural_key: `nager:${cc}:${h.date}:${slugify(h.name)}` });
  }
  return out;
}

export function nagerTasks(now: Date): string[] {
  const year = now.getUTCFullYear();
  const years = now.getUTCMonth() >= 9 ? [year, year + 1] : [year];
  const urls = ["https://date.nager.at/api/v3/NextPublicHolidaysWorldwide"];
  for (const cc of PRIORITY_COUNTRIES.slice(0, 15)) for (const y of years) urls.push(`https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`);
  return urls;
}

export async function collectNager(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  const seen = new Set<string>();
  out.nextOffset = await runSlice(nagerTasks(ctx.now), step, async (url) => {
    try {
      out.calls++;
      for (const r of parseNagerHolidays(await ctx.fetchJson(url), collectedAt, ctx.validCountries)) if (!seen.has(r.natural_key)) { seen.add(r.natural_key); out.dates.push(r); }
    } catch (e) { out.partialErrors.push(errorText(`feriados (${url.split("/v3/")[1]})`, e)); }
  });
  return out;
}

// ───────────────────────── Banco Mundial (contexto do país)

export const WORLD_BANK_INDICATORS = [
  { id: "IT.NET.USER.ZS", label: "Usuários de internet", unit: "% da população" },
  { id: "NY.GDP.PCAP.CD", label: "Renda por habitante (PIB per capita)", unit: "US$ correntes por ano" },
] as const;

type WbRow = { country?: { id?: string }; date?: string; value?: number | null };

export function parseWorldBank(json: unknown, indicator: (typeof WORLD_BANK_INDICATORS)[number], collectedAt: string, valid: Set<string>): SignalRow[] {
  if (!Array.isArray(json) || !Array.isArray(json[1])) return [];
  const out: SignalRow[] = [];
  for (const row of json[1] as WbRow[]) {
    const cc = row.country?.id?.toUpperCase();
    if (!cc || !valid.has(cc) || row.value == null || !Number.isFinite(Number(row.value)) || !row.date) continue;
    out.push({
      signal_type: "contexto", country_code: cc, category: indicator.id, term: indicator.label, trend: null,
      value: Number(row.value), unit: indicator.unit, window_label: `ano ${row.date}`, collected_at: collectedAt,
      confidence: "alta", methodology: `Banco Mundial, indicador ${indicator.id}, valor mais recente publicado (ano ${row.date}).`,
      source_type: "observado", source_url: `https://data.worldbank.org/indicator/${indicator.id}?locations=${cc}`,
      natural_key: `wb:${indicator.id}:${cc}:${row.date}`,
    });
  }
  return out;
}

export async function collectWorldBank(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  out.nextOffset = await runSlice([...WORLD_BANK_INDICATORS], step, async (ind) => {
    try { out.calls++; out.signals.push(...parseWorldBank(await ctx.fetchJson(`https://api.worldbank.org/v2/country/all/indicator/${ind.id}?format=json&mrnev=1&per_page=400`), ind, collectedAt, ctx.validCountries)); }
    catch (e) { out.partialErrors.push(errorText(`Banco Mundial ${ind.id}`, e)); }
  });
  return out;
}

// ───────────────────────── Wikimedia (interesse por país)

type WmArticle = { article?: string; project?: string; views_ceil?: number; rank?: number };

const WM_SKIP = /^(Main_Page|Special:|Especial:|Wikip[ée]dia:|Wikipedia:|Portal:|-)/i;

export function parseWikimediaTopPerCountry(json: unknown, country: string, day: string, collectedAt: string, limit = 10): SignalRow[] {
  const items = (json as { items?: Array<{ articles?: WmArticle[] }> } | null)?.items;
  const articles = items?.[0]?.articles;
  if (!Array.isArray(articles)) return [];
  const out: SignalRow[] = [];
  for (const a of articles) {
    if (out.length >= limit) break;
    if (!a.article || !a.project || WM_SKIP.test(a.article) || a.article.includes(":")) continue;
    const domain = `${a.project}.org`;
    out.push({
      signal_type: "interesse", country_code: country, category: a.project, term: a.article.replace(/_/g, " "), trend: null,
      value: typeof a.views_ceil === "number" ? a.views_ceil : null, unit: "visualizações no dia (arredondadas para cima pela Wikimedia)",
      window_label: `dia ${day}`, collected_at: collectedAt, confidence: "media",
      methodology: `Wikimedia Analytics API, top-per-country, ${country}, ${day}. Posição ${a.rank ?? "?"}. Atenção, não intenção de compra.`,
      source_type: "observado", source_url: `https://${domain}/wiki/${encodeURIComponent(a.article)}`,
      natural_key: `wm:${country}:${day}:${a.project}:${a.article}`.slice(0, 400),
    });
  }
  return out;
}

export async function collectWikimedia(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  const day = new Date(ctx.now.getTime() - 2 * 86_400_000).toISOString().slice(0, 10);
  const [y, m, dd] = day.split("-");
  out.nextOffset = await runSlice([...PRIORITY_COUNTRIES], step, async (cc, i) => {
    if (i) await pause(ctx, 500);
    try {
      out.calls++;
      const json = await ctx.fetchJson(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top-per-country/${cc}/all-access/${y}/${m}/${dd}`, { headers: { "User-Agent": WIKIMEDIA_USER_AGENT, "Api-User-Agent": WIKIMEDIA_USER_AGENT } });
      out.signals.push(...parseWikimediaTopPerCountry(json, cc, day, collectedAt));
    } catch (e) { out.partialErrors.push(errorText(`Wikimedia ${cc}`, e)); }
  });
  return out;
}

// ───────────────────────── YouTube Data API v3 (vídeos em alta)

type YtItem = { id?: string; snippet?: { title?: string; categoryId?: string; publishedAt?: string }; statistics?: { viewCount?: string } };

export function parseYouTubePopular(json: unknown, country: string, collectedAt: string): SignalRow[] {
  const items = (json as { items?: YtItem[] } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.filter((i) => i.id && i.snippet?.title).map((i) => ({
    signal_type: "video" as const, country_code: country, category: i.snippet?.categoryId ? `youtube:categoria:${i.snippet.categoryId}` : null,
    term: i.snippet!.title!.slice(0, 300), trend: null, value: i.statistics?.viewCount ? Number(i.statistics.viewCount) : null,
    unit: "visualizações totais do vídeo", window_label: "lista atual de populares", collected_at: collectedAt, confidence: "media" as const,
    methodology: `YouTube Data API v3, videos.list chart=mostPopular regionCode=${country}. Atenção, não venda.`,
    source_type: "observado" as const, source_url: `https://www.youtube.com/watch?v=${i.id}`, natural_key: `yt:${country}:${i.id}`,
  }));
}

export const YOUTUBE_COUNTRIES = ["BR", "PT", "US", "MX", "ES", "AR", "CO", "GB", "FR", "DE"] as const;

export async function collectYouTube(ctx: CollectorContext, quotaLeft: number | null, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  const key = ctx.env("YOUTUBE_API_KEY");
  if (!key) { out.partialErrors.push("Falta a credencial YOUTUBE_API_KEY."); return out; }
  out.nextOffset = await runSlice([...YOUTUBE_COUNTRIES], step, async (cc) => {
    if (quotaLeft != null && out.quotaUsed + 1 > quotaLeft) { out.partialErrors.push("Cota do dia atingida; o restante fica para amanhã."); return true; }
    try {
      out.calls++;
      out.quotaUsed += 1; // videos.list costs 1 unit (YouTube quota table)
      const json = await ctx.fetchJson(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&maxResults=10&regionCode=${cc}&key=${encodeURIComponent(key)}`);
      out.signals.push(...parseYouTubePopular(json, cc, collectedAt));
    } catch (e) {
      out.partialErrors.push(errorText(`YouTube ${cc}`, e));
      if (e instanceof RadarFetchError && (e.reason === "quotaExceeded" || e.reason === "keyInvalid" || e.status === 400 || e.status === 403)) return true;
    }
    return false;
  });
  return out;
}

// ───────────────────────── Google Trends — "Em alta agora" (feed RSS oficial e público, sem login)

/** Countries read from the Google Trends trending-searches feed (Google supports ~125; this keeps each run small). */
export const GOOGLE_TRENDS_COUNTRIES = [...PRIORITY_COUNTRIES] as const;

const xmlText = (block: string, tag: string) => {
  const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!m) return null;
  return m[1]!.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
};

/** "20,000+" / "1000+" → 20000 / 1000 (Google's own lower bound). Null when absent. */
export function parseApproxTraffic(v: string | null): number | null {
  if (!v) return null;
  const n = Number(v.replace(/[^0-9]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function parseGoogleTrendsRss(xml: unknown, country: string, collectedAt: string): SignalRow[] {
  if (typeof xml !== "string" || !xml.includes("<item>")) return [];
  const items = xml.split("<item>").slice(1).map((b) => b.split("</item>")[0]!);
  const out: SignalRow[] = [];
  for (const it of items.slice(0, 25)) {
    const term = xmlText(it, "title");
    if (!term) continue;
    const pub = xmlText(it, "pubDate");
    const pubDate = pub && !Number.isNaN(Date.parse(pub)) ? new Date(pub) : new Date(collectedAt);
    const day = pubDate.toISOString().slice(0, 10);
    const news = xmlText(it, "ht:news_item_title");
    out.push({
      signal_type: "busca", country_code: country, category: "google:em-alta", term: term.slice(0, 300), trend: "alta",
      value: parseApproxTraffic(xmlText(it, "ht:approx_traffic")), unit: "buscas no Google (mínimo aproximado informado pelo Google)",
      window_label: `em alta desde ${day}`, collected_at: collectedAt, confidence: "media",
      methodology: `Feed público oficial do Google Trends "Em alta agora" (trends.google.com/trending/rss?geo=${country}). Buscas que dispararam no país nas últimas horas; o número é a faixa mínima do Google, não o volume exato.${news ? ` Notícia ligada: ${news.slice(0, 160)}` : ""}`,
      source_type: "observado", source_url: `https://trends.google.com/trends/explore?geo=${country}&q=${encodeURIComponent(term)}`,
      natural_key: `gtr:${country}:${day}:${slugify(term)}`,
    });
  }
  return out;
}

export async function collectGoogleTrendsRss(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  const countries = GOOGLE_TRENDS_COUNTRIES.filter((c) => ctx.validCountries.has(c));
  out.nextOffset = await runSlice(countries, step, async (cc, i) => {
    if (i > 0) await pause(ctx, 400);
    try {
      out.calls++;
      const xml = await ctx.fetchJson(`https://trends.google.com/trending/rss?geo=${cc}`, { as: "text", headers: { Accept: "application/rss+xml, application/xml" } });
      out.signals.push(...parseGoogleTrendsRss(xml, cc, collectedAt));
    } catch (e) {
      out.partialErrors.push(errorText(`Google Trends ${cc}`, e));
      if (e instanceof RadarFetchError && e.status === 429) return true;
    }
    return false;
  });
  return out;
}

// ───────────────────────── Google Ads — Planejador de Palavras-chave (via conexão Google Ads da Lovable)

export const GOOGLE_ADS_GATEWAY = "https://connector-gateway.lovable.dev/google_ads";
export const GOOGLE_ADS_API_VERSION = "v25";

/** Language per country (Google Ads languageConstants) and the product-category seeds used in that language. */
export const GADS_LANG = {
  pt: { id: 1014, seeds: ["air fryer", "fone bluetooth", "smartwatch", "skincare", "suplemento", "curso online", "tênis", "aspirador robô"] },
  es: { id: 1003, seeds: ["freidora de aire", "audífonos bluetooth", "smartwatch", "skincare", "suplementos", "curso online", "zapatillas", "aspiradora robot"] },
  en: { id: 1000, seeds: ["air fryer", "bluetooth headphones", "smartwatch", "skincare", "supplements", "online course", "sneakers", "robot vacuum"] },
  fr: { id: 1002, seeds: ["friteuse sans huile", "écouteurs bluetooth", "montre connectée", "soin visage", "compléments alimentaires", "formation en ligne", "baskets", "aspirateur robot"] },
  de: { id: 1001, seeds: ["heißluftfritteuse", "bluetooth kopfhörer", "smartwatch", "hautpflege", "nahrungsergänzungsmittel", "online kurs", "sneaker", "saugroboter"] },
  it: { id: 1004, seeds: ["friggitrice ad aria", "cuffie bluetooth", "smartwatch", "skincare", "integratori", "corso online", "sneakers", "robot aspirapolvere"] },
  ja: { id: 1005, seeds: ["ノンフライヤー", "ワイヤレスイヤホン", "スマートウォッチ", "スキンケア", "サプリメント", "オンライン講座", "スニーカー", "ロボット掃除機"] },
} as const;
export type GadsLang = keyof typeof GADS_LANG;

export const GOOGLE_ADS_COUNTRY_LANG: Record<string, GadsLang> = {
  BR: "pt", PT: "pt", AO: "pt", MZ: "pt",
  MX: "es", ES: "es", AR: "es", CO: "es", CL: "es", PE: "es",
  UY: "es", EC: "es", BO: "es", PY: "es", GT: "es", CR: "es", DO: "es", PA: "es",
  US: "en", GB: "en", CA: "en", AU: "en", IN: "en", ZA: "en",
  NZ: "en", IE: "en", SG: "en", PH: "en", NG: "en", KE: "en", MY: "en",
  FR: "fr", BE: "fr", DE: "de", AT: "de", CH: "de", IT: "it", JP: "ja",
};

/** Google Ads country criterion id = 2000 + ISO 3166-1 numeric (e.g. BR 076 → 2076). */
export function googleAdsGeoId(iso2: string, numericToAlpha2: Record<string, string>): number | null {
  const entry = Object.entries(numericToAlpha2).find(([, a2]) => a2 === iso2.toUpperCase());
  return entry ? 2000 + Number(entry[0]) : null;
}

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
type GadsMonth = { month?: string; year?: string | number; monthlySearches?: string | number };
type GadsIdea = { text?: string; keywordIdeaMetrics?: { avgMonthlySearches?: string | number; competition?: string; monthlySearchVolumes?: GadsMonth[]; lowTopOfPageBidMicros?: string | number; highTopOfPageBidMicros?: string | number } };

/** Last 3 months vs the 3 before (Google's own monthly numbers). ±15% = stable; fewer than 6 months = no trend. */
export function plannerTrend(months: GadsMonth[] | undefined): "alta" | "estavel" | "baixa" | null {
  const sorted = (months ?? [])
    .map((m) => ({ k: Number(m.year) * 12 + MONTHS.indexOf(String(m.month)), v: Number(m.monthlySearches) }))
    .filter((m) => Number.isFinite(m.k) && m.k > 0 && Number.isFinite(m.v))
    .sort((a, b) => a.k - b.k);
  if (sorted.length < 6) return null;
  const last = sorted.slice(-3).reduce((s, m) => s + m.v, 0);
  const prev = sorted.slice(-6, -3).reduce((s, m) => s + m.v, 0);
  if (prev <= 0) return last > 0 ? "alta" : null;
  const change = (last - prev) / prev;
  return change > 0.15 ? "alta" : change < -0.15 ? "baixa" : "estavel";
}

function latestMonthLabel(months: GadsMonth[] | undefined): string | null {
  let best: { k: number; label: string } | null = null;
  for (const m of months ?? []) {
    const idx = MONTHS.indexOf(String(m.month));
    const y = Number(m.year);
    if (idx < 0 || !Number.isFinite(y)) continue;
    const k = y * 12 + idx;
    if (!best || k > best.k) best = { k, label: `${y}-${String(idx + 1).padStart(2, "0")}` };
  }
  return best?.label ?? null;
}

const COMPETITION_PT: Record<string, string> = { LOW: "baixa", MEDIUM: "média", HIGH: "alta" };

export function parseKeywordIdeas(json: unknown, country: string, collectedAt: string, currency: string | null, limit = 20): SignalRow[] {
  const results = (json as { results?: GadsIdea[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  const ideas = results
    .filter((r) => typeof r.text === "string" && r.text.trim() && r.keywordIdeaMetrics?.avgMonthlySearches != null && Number(r.keywordIdeaMetrics.avgMonthlySearches) > 0)
    .sort((a, b) => Number(b.keywordIdeaMetrics!.avgMonthlySearches) - Number(a.keywordIdeaMetrics!.avgMonthlySearches))
    .slice(0, limit);
  return ideas.map((r) => {
    const m = r.keywordIdeaMetrics!;
    const term = r.text!.trim().slice(0, 300);
    const month = latestMonthLabel(m.monthlySearchVolumes) ?? collectedAt.slice(0, 7);
    const lo = m.lowTopOfPageBidMicros != null ? Number(m.lowTopOfPageBidMicros) / 1e6 : null;
    const hi = m.highTopOfPageBidMicros != null ? Number(m.highTopOfPageBidMicros) / 1e6 : null;
    const bid = lo != null && hi != null && currency ? ` Lance para o topo da página: ${lo.toFixed(2)}–${hi.toFixed(2)} ${currency} (moeda da conta).` : "";
    const comp = m.competition && COMPETITION_PT[m.competition] ? ` Concorrência de anunciantes: ${COMPETITION_PT[m.competition]}.` : "";
    return {
      signal_type: "busca" as const, country_code: country, category: "google-ads:planejador", term, trend: plannerTrend(m.monthlySearchVolumes),
      value: Number(m.avgMonthlySearches), unit: "buscas por mês no Google (média de 12 meses, arredondada pelo Google)",
      window_label: `12 meses até ${month}`, collected_at: collectedAt, confidence: "alta" as const,
      methodology: `Planejador de Palavras-chave do Google Ads (KeywordPlanIdeaService.GenerateKeywordIdeas), país ${country}. Tendência = últimos 3 meses contra os 3 anteriores (±15% = estável).${comp}${bid}`,
      source_type: "observado" as const, source_url: `https://trends.google.com/trends/explore?geo=${country}&q=${encodeURIComponent(term)}`,
      natural_key: `gads:${country}:${month}:${slugify(term)}`,
    };
  });
}

export function googleAdsHeaders(ctx: Pick<CollectorContext, "env">): Record<string, string> | null {
  const lovable = ctx.env("LOVABLE_API_KEY");
  const conn = ctx.env("GOOGLE_ADS_API_KEY");
  if (!lovable || !conn) return null;
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": conn, "Content-Type": "application/json" };
}

/** Account used for planning: GOOGLE_ADS_CUSTOMER_ID when saved, otherwise the first account the connection can reach. */
export async function googleAdsAccount(ctx: Pick<CollectorContext, "env" | "fetchJson">, headers: Record<string, string>): Promise<{ id: string; currency: string | null } | null> {
  let id = ctx.env("GOOGLE_ADS_CUSTOMER_ID")?.replace(/-/g, "") ?? null;
  if (!id) {
    const list = (await ctx.fetchJson(`${GOOGLE_ADS_GATEWAY}/${GOOGLE_ADS_API_VERSION}/customers:listAccessibleCustomers`, { headers })) as { resourceNames?: string[] } | null;
    id = list?.resourceNames?.[0]?.split("/")[1] ?? null;
  }
  if (!id) return null;
  let currency: string | null = null;
  try {
    const res = (await ctx.fetchJson(`${GOOGLE_ADS_GATEWAY}/${GOOGLE_ADS_API_VERSION}/customers/${id}/googleAds:search`, { method: "POST", headers, body: JSON.stringify({ query: "SELECT customer.currency_code FROM customer LIMIT 1" }) })) as { results?: Array<{ customer?: { currencyCode?: string } }> } | null;
    currency = res?.results?.[0]?.customer?.currencyCode ?? null;
  } catch { /* currency is only used to label bids; omitted when unreadable */ }
  return { id, currency };
}

export async function collectGoogleAdsPlanner(ctx: CollectorContext, numericToAlpha2: Record<string, string>, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const out = emptyOutput();
  const headers = googleAdsHeaders(ctx);
  if (!headers) { out.partialErrors.push("Google Ads não está conectado a este projeto."); return out; }
  let account: { id: string; currency: string | null } | null;
  try { out.calls++; account = await googleAdsAccount(ctx, headers); }
  catch (e) { out.partialErrors.push(errorText("Google Ads (conta)", e)); return out; }
  if (!account) { out.partialErrors.push("A conexão do Google Ads não tem nenhuma conta de anúncios."); return out; }
  const countries = Object.keys(GOOGLE_ADS_COUNTRY_LANG).filter((c) => ctx.validCountries.has(c) && googleAdsGeoId(c, numericToAlpha2));
  out.nextOffset = await runSlice(countries, step, async (cc, i) => {
    if (i > 0) await pause(ctx, 1100); // planning requests are rate-limited (about 1 per second)
    const lang = GADS_LANG[GOOGLE_ADS_COUNTRY_LANG[cc]!];
    try {
      out.calls++;
      const json = await ctx.fetchJson(`${GOOGLE_ADS_GATEWAY}/${GOOGLE_ADS_API_VERSION}/customers/${account!.id}:generateKeywordIdeas`, {
        method: "POST", headers,
        body: JSON.stringify({ language: `languageConstants/${lang.id}`, geoTargetConstants: [`geoTargetConstants/${googleAdsGeoId(cc, numericToAlpha2)}`], keywordPlanNetwork: "GOOGLE_SEARCH", includeAdultKeywords: false, keywordSeed: { keywords: [...lang.seeds] }, pageSize: 100 }),
      });
      out.signals.push(...parseKeywordIdeas(json, cc, collectedAt, account!.currency));
    } catch (e) {
      out.partialErrors.push(errorText(`Google Ads ${cc}`, e));
      if (e instanceof RadarFetchError && (e.status === 401 || e.status === 403 || e.status === 429)) return true;
    }
    return false;
  });
  return out;
}

// ───────────────────────── Mercado Livre (tendências de busca)

/** Mercado Livre site per country (only countries where /trends exists). */
export const ML_SITES: Record<string, string> = { AR: "MLA", BR: "MLB", CL: "MLC", MX: "MLM", CO: "MCO", UY: "MLU", PE: "MPE" };

/** ISO week label (e.g. 2026-W45): the trends list is updated weekly, so one row per term per week keeps history. */
export function isoWeek(d: Date): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86_400_000 + 1) / 7);
  return `${y}-W${String(week).padStart(2, "0")}`;
}

export function parseMlTrends(json: unknown, country: string, collectedAt: string, week: string): SignalRow[] {
  if (!Array.isArray(json)) return [];
  const site = ML_SITES[country] ?? "";
  return (json as Array<{ keyword?: unknown; url?: unknown }>)
    .filter((t) => typeof t.keyword === "string" && t.keyword.trim())
    .slice(0, 50)
    .map((t, i) => ({
      signal_type: "busca" as const, country_code: country, category: "mercadolivre:tendencias", term: String(t.keyword).trim().slice(0, 300),
      trend: null, value: i + 1, unit: "posição na lista de tendências", window_label: `semana ${week}`, collected_at: collectedAt, confidence: "media" as const,
      methodology: `API oficial do Mercado Livre, GET /trends/${site}: lista das buscas em destaque no país, atualizada semanalmente. Posição = ordem da lista; não informa volume.`,
      source_type: "observado" as const, source_url: typeof t.url === "string" && /^https:\/\//.test(t.url) ? t.url : null,
      natural_key: `ml-trends:${country}:${week}:${slugify(String(t.keyword))}`,
    }));
}

/** App token via client_credentials (the app's own credentials; valid a few hours, requested fresh on each run). */
export async function mercadoLivreToken(ctx: CollectorContext): Promise<string | null> {
  const id = ctx.env("MERCADOLIVRE_CLIENT_ID");
  const secret = ctx.env("MERCADOLIVRE_CLIENT_SECRET");
  if (!id || !secret) return null;
  const body = new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }).toString();
  const json = (await ctx.fetchJson("https://api.mercadolibre.com/oauth/token", { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } })) as { access_token?: string } | null;
  return json?.access_token ?? null;
}

export async function collectMlTrends(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const collectedAt = ctx.now.toISOString();
  const week = isoWeek(ctx.now);
  const out = emptyOutput();
  let token: string | null;
  try { out.calls++; token = await mercadoLivreToken(ctx); }
  catch (e) { out.partialErrors.push(errorText("Mercado Livre (autorização do app)", e)); return out; }
  if (!token) { out.partialErrors.push("Mercado Livre não devolveu autorização: confira MERCADOLIVRE_CLIENT_ID e MERCADOLIVRE_CLIENT_SECRET."); return out; }
  const countries = Object.keys(ML_SITES).filter((c) => ctx.validCountries.has(c));
  out.nextOffset = await runSlice(countries, step, async (cc, i) => {
    if (i > 0) await pause(ctx, 300);
    try {
      out.calls++;
      const json = await ctx.fetchJson(`https://api.mercadolibre.com/trends/${ML_SITES[cc]}`, { headers: { Authorization: `Bearer ${token}` } });
      out.signals.push(...parseMlTrends(json, cc, collectedAt, week));
    } catch (e) {
      out.partialErrors.push(errorText(`Mercado Livre ${cc}`, e));
      if (e instanceof RadarFetchError && (e.status === 401 || e.status === 403)) return true;
    }
    return false;
  });
  return out;
}

// ───────────────────────── GDELT DOC 2.0 (contexto de notícias; nunca demanda/vendas)

export const GDELT_DOC_ENDPOINT = "https://api.gdeltproject.org/api/v2/doc/doc";
export const GDELT_NEWS_QUERY = '(ecommerce OR "e-commerce" OR "online shopping" OR retail)';

type GdeltArticle = { url?: unknown; title?: unknown; domain?: unknown; seendate?: unknown; language?: unknown; sourcecountry?: unknown };

/** Accepts only real article records with HTTPS URLs; malformed/HTML rate-limit bodies become no rows. */
export function parseGdeltNews(json: unknown, collectedAt: string, limit = 40): SignalRow[] {
  const articles = (json as { articles?: GdeltArticle[] } | null)?.articles;
  if (!Array.isArray(articles)) return [];
  const out: SignalRow[] = [];
  const seen = new Set<string>();
  for (const article of articles) {
    if (out.length >= limit) break;
    if (typeof article.title !== "string" || !article.title.trim() || typeof article.url !== "string") continue;
    let url: URL;
    try { url = new URL(article.url); } catch { continue; }
    if (url.protocol !== "https:" || seen.has(url.href)) continue;
    seen.add(url.href);
    const rawDate = typeof article.seendate === "string" ? article.seendate : null;
    const date = rawDate && /^\d{8}T\d{6}Z$/.test(rawDate)
      ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
      : rawDate && !Number.isNaN(Date.parse(rawDate)) ? new Date(rawDate).toISOString().slice(0, 10) : null;
    const domain = typeof article.domain === "string" ? article.domain.slice(0, 160) : url.hostname;
    out.push({
      signal_type: "contexto", country_code: null, category: "gdelt:noticias_comercio_digital",
      term: article.title.trim().slice(0, 300), trend: null, value: null,
      unit: "artigo de notícia; não representa buscas, intenção de compra ou vendas",
      window_label: date ? `notícia observada em ${date}` : "notícia recente (data informada pela fonte)",
      collected_at: collectedAt, confidence: "baixa",
      methodology: `GDELT DOC 2.0 ArtList, janela móvel de 24h, consulta global sobre comércio eletrônico/varejo. Cobertura editorial e atenção contextual; não mede demanda de produto nem vendas. Domínio: ${domain}.`,
      source_type: "observado", source_url: url.href, natural_key: `gdelt:${url.href}`,
    });
  }
  return out;
}

/** One global request per scheduled cycle: GDELT throttles requests and is context-only. */
export async function collectGdeltNews(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const out = emptyOutput();
  const tasks = [`${GDELT_DOC_ENDPOINT}?query=${encodeURIComponent(GDELT_NEWS_QUERY)}&mode=ArtList&format=json&maxrecords=40&timespan=24h&sort=DateDesc`];
  out.nextOffset = await runSlice(tasks, step, async (url) => {
    try {
      out.calls++;
      out.signals.push(...parseGdeltNews(await ctx.fetchJson(url), ctx.now.toISOString()));
      return false;
    } catch (e) {
      out.partialErrors.push(errorText("GDELT DOC 2.0", e));
      return true;
    }
  });
  return out;
}

// ───────────────────────── IBGE SIDRA — população estimada municipal (contexto, não demanda)

export const IBGE_POPULATION_TABLE = "6579";
export const IBGE_POPULATION_VARIABLE = "9324";
export const IBGE_POPULATION_URL = ibgeSidraUrl(IBGE_POPULATION_TABLE, IBGE_POPULATION_VARIABLE, "last 1", "N6");

export async function collectIbgePopulation(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const out = emptyOutput();
  out.nextOffset = await runSlice([IBGE_POPULATION_URL], step, async (url) => {
    try {
      if (!ctx.validCountries.has("BR")) {
        out.partialErrors.push("IBGE SIDRA: o país BR não está cadastrado no Radar.");
        return true;
      }
      out.calls++;
      const observations = parseIbgeSidra(await ctx.fetchJson(url), {
        tableId: IBGE_POPULATION_TABLE,
        variableId: IBGE_POPULATION_VARIABLE,
        period: "último período publicado",
        collectedAt: ctx.now.toISOString(),
        sourceUrl: url,
      });
      for (const row of observations) {
        if (!row.geoCode || !row.geoLabel || typeof row.value !== "number") continue;
        out.signals.push({
          signal_type: "contexto", country_code: "BR", category: "ibge:populacao-residente-estimada",
          term: `População residente estimada — ${row.geoLabel}`, trend: null, value: row.value, unit: "pessoas",
          window_label: `ano ${row.referencePeriod}`, collected_at: row.collectedAt, confidence: "media",
          methodology: `IBGE SIDRA, tabela 6579, variável 9324. Estimativa oficial de população residente do município ${row.geoLabel}; não é contagem censitária e não representa demanda nem vendas.`,
          source_type: "estimado", source_url: row.sourceUrl,
          natural_key: `ibge:sidra:6579:9324:${row.geoCode}:${row.referencePeriod}`,
        });
      }
      if (!out.signals.length) out.partialErrors.push("IBGE SIDRA não devolveu observações municipais válidas para a última referência.");
    } catch (e) {
      out.partialErrors.push(errorText("IBGE SIDRA população municipal", e));
    }
    return true;
  });
  return out;
}

// ───────────────────────── Banco Central SGS — indicadores macroeconômicos (contexto, não demanda)

export const BCB_CONTEXT_SERIES = [
  { code: 1, label: "Dólar comercial — venda", unit: "R$/US$", observations: 30 },
  { code: 433, label: "IPCA — variação mensal", unit: "% ao mês", observations: 24 },
  { code: 4447, label: "IPCA — bens comercializáveis", unit: "% ao mês", observations: 24 },
] as const;

export async function collectBcbContext(ctx: CollectorContext, step: Step = FULL_RUN): Promise<CollectorOutput> {
  const out = emptyOutput();
  if (!ctx.validCountries.has("BR")) {
    out.partialErrors.push("Banco Central SGS: o país BR não está cadastrado no Radar.");
    return out;
  }
  out.nextOffset = await runSlice([...BCB_CONTEXT_SERIES], step, async (series, i) => {
    if (i > 0) await pause(ctx, 250);
    try {
      out.calls++;
      const url = bcbSgsRecentUrl(series.code, series.observations);
      const observations = parseBcbSgs(await ctx.fetchJson(url), {
        seriesCode: series.code, label: series.label, unit: series.unit,
        collectedAt: ctx.now.toISOString(), sourceUrl: url,
      });
      for (const row of observations) {
        out.signals.push({
          signal_type: "contexto", country_code: "BR", category: `bcb:sgs:${series.code}`,
          term: row.label, trend: null, value: typeof row.value === "number" ? row.value : null,
          unit: row.unit, window_label: `referência ${row.referencePeriod}`, collected_at: row.collectedAt,
          confidence: "alta", methodology: row.methodology + " Indicador macroeconômico; não representa demanda ou vendas.",
          source_type: "observado", source_url: row.sourceUrl,
          natural_key: `bcb:sgs:${series.code}:${row.referencePeriod}`,
        });
      }
      if (!observations.length) out.partialErrors.push(`BCB SGS série ${series.code}: nenhuma observação válida retornada.`);
    } catch (e) {
      out.partialErrors.push(errorText(`BCB SGS série ${series.code}`, e));
    }
  });
  return out;
}

// ───────────────────────── helpers

export function errorText(what: string, e: unknown): string {
  if (e instanceof RadarFetchError) return `${what}: ${e.message}`;
  return `${what}: falha de rede ou resposta inválida`;
}

/** Removes anything that looks like a credential from a message before it is stored or shown. */
export function redactSecrets(message: string): string {
  return message
    .replace(/([?&](key|token|access_token|api_key|apikey)=)[^&\s]+/gi, "$1[oculto]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer [oculto]")
    .slice(0, 500);
}

export const COLLECTORS: Record<string, (ctx: CollectorContext, quotaLeft: number | null, step: Step) => Promise<CollectorOutput>> = {
  nager_feriados: (ctx, _q, step) => collectNager(ctx, step),
  banco_mundial: (ctx, _q, step) => collectWorldBank(ctx, step),
  wikimedia_interesse: (ctx, _q, step) => collectWikimedia(ctx, step),
  youtube_populares: (ctx, q, step) => collectYouTube(ctx, q, step),
  ml_tendencias: (ctx, _q, step) => collectMlTrends(ctx, step),
  google_trends_rss: (ctx, _q, step) => collectGoogleTrendsRss(ctx, step),
  google_ads_planejador: (ctx, _q, step) => collectGoogleAdsPlanner(ctx, ISO_NUMERIC_TO_ALPHA2, step),
  gdelt_news: (ctx, _q, step) => collectGdeltNews(ctx, step),
  ibge_sidra_populacao: (ctx, _q, step) => collectIbgePopulation(ctx, step),
  bcb_sgs_contexto: (ctx, _q, step) => collectBcbContext(ctx, step),
};
