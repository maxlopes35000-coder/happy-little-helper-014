/**
 * Radar collectors (pure orchestration + parsers). Network access is injected (`fetchJson`) so every collector
 * is tested with recorded responses. Only official APIs and legitimate public data — no scraping.
 * Each row carries a natural_key so running a collector twice never duplicates data.
 */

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
export const STEP_SIZE: Record<string, number> = { nager_feriados: 6, banco_mundial: 2, wikimedia_interesse: 4, youtube_populares: 10 };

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
export type FetchJson = (url: string, init?: { headers?: Record<string, string> }) => Promise<unknown | null>;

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
    if (i) await pause(ctx, 700);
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

// ───────────────────────── helpers

export function errorText(what: string, e: unknown): string {
  if (e instanceof RadarFetchError) return `${what}: ${e.message}`;
  return `${what}: falha de rede ou resposta inválida`;
}

/** Removes anything that looks like a credential from a message before it is stored or shown. */
export function redactSecrets(message: string): string {
  return message
    .replace(/([?&](key|token|access_token|api_key|apikey)=)[^&\s]+/gi, "$1[oculto]")
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/g, "Bearer [oculto]")
    .slice(0, 500);
}

export const COLLECTORS: Record<string, (ctx: CollectorContext, quotaLeft: number | null, step: Step) => Promise<CollectorOutput>> = {
  nager_feriados: (ctx, _q, step) => collectNager(ctx, step),
  banco_mundial: (ctx, _q, step) => collectWorldBank(ctx, step),
  wikimedia_interesse: (ctx, _q, step) => collectWikimedia(ctx, step),
  youtube_populares: (ctx, q, step) => collectYouTube(ctx, q, step),
};
