/**
 * Radar globe model (pure). Turns rows from radar_globe_points + the project's offers into the points drawn on
 * the globe. Every point is backed by at least one real row (or is a DEMO point, never mixed with real ones).
 * Colors: prata (estável/neutro), âmbar (atenção), verde (em alta), azul gelo (em baixa) — never red.
 */
import { freshness } from "./sources";

export type LayerId = "ofertas" | "interesse" | "datas" | "video" | "busca" | "anuncios" | "vendas" | "renda" | "internet";

export type LayerInfo = { id: LayerId; label: string; viewLayer: string | null; sources: string[]; what: string; waitingReason?: string };

export const LAYERS: LayerInfo[] = [
  { id: "ofertas", label: "Ofertas", viewLayer: null, sources: ["market_radar_offers"], what: "Ofertas que você registrou no radar, com a nota de oportunidade." },
  { id: "datas", label: "Datas comemorativas", viewLayer: "data", sources: ["nager_feriados"], what: "Feriados nacionais dos próximos 60 dias (Nager.Date)." },
  { id: "interesse", label: "Interesse (Wikipédia)", viewLayer: "interesse", sources: ["wikimedia_interesse"], what: "Assuntos mais lidos na Wikipédia em cada país. Atenção, não compra." },
  { id: "video", label: "Atenção em vídeo", viewLayer: "video", sources: ["youtube_populares"], what: "Vídeos em alta no YouTube por país.", waitingReason: "Nenhuma coleta do YouTube nas camadas atuais (confira Fontes e saúde)." },
  { id: "busca", label: "Demanda de busca", viewLayer: "busca", sources: ["google_trends_rss", "google_ads_planejador", "google_trends_api", "ml_tendencias"], what: "O que as pessoas buscam no Google em cada país: o que disparou agora (Google Trends) e quantas buscas por mês cada produto tem (Planejador do Google Ads).", waitingReason: "Aguardando a primeira coleta do Google Trends ou do Planejador do Google Ads." },
  { id: "anuncios", label: "Anúncios", viewLayer: "anuncio", sources: ["meta_biblioteca_api", "google_transparencia_bq"], what: "Anúncios na União Europeia/Reino Unido e registros do modo assistido.", waitingReason: "Aguardando a Biblioteca de Anúncios da Meta ou registros manuais." },
  { id: "renda", label: "Poder de compra", viewLayer: "renda", sources: ["banco_mundial"], what: "Renda por habitante (PIB per capita, US$) publicada pelo Banco Mundial. Contexto do país, não prova de venda.", waitingReason: "Aguardando a coleta do Banco Mundial." },
  { id: "internet", label: "Pessoas online", viewLayer: "internet", sources: ["banco_mundial"], what: "% da população que usa internet (Banco Mundial). Contexto do país, não prova de venda.", waitingReason: "Aguardando a coleta do Banco Mundial." },
  { id: "vendas", label: "Minhas vendas", viewLayer: "venda_propria", sources: ["minhas_vendas"], what: "Cada venda paga acende o país do comprador.", waitingReason: "O checkout ainda não grava o país do comprador (planejado)." },
];

export type PointColor = "prata" | "ambar" | "verde" | "azul";
export type Trend = "alta" | "estavel" | "baixa";

export type GlobeViewRow = {
  iso2: string; name_pt: string; lat: number; lng: number; layer: string; signals: number;
  last_collected_at: string | null; sources: string[]; cadence_minutes: number | null;
  trend_up: number; trend_stable: number; trend_down: number; next_date: string | null;
  value_num?: number | null; value_window?: string | null;
};

export type OfferEntryMode = "coletado" | "manual" | "importado";

export type RadarOffer = {
  id: string; name: string; countryCode: string | null; offerType: string; category: string | null;
  score: number | null; trend: Trend | null; lastSeenAt: string; missingCriteria: string[];
  /** Optional details used by the Ofertas/Oportunidades tabs. */
  entryMode?: OfferEntryMode; firstSeenAt?: string; source?: string; sourceUrl?: string | null; savedProductId?: string | null;
  /** Actual listing price from a marketplace response; not a recommended selling price. */
  observedPrice?: number | null; observedCurrency?: string | null;
};

export type CountryRef = { iso2: string; name_pt: string; lat: number; lng: number; languages: string[]; continent: string; iso_num?: string | null };

export type GlobePoint = {
  key: string; layer: LayerId; iso2: string; name: string; lat: number; lng: number;
  color: PointColor; size: number; brightness: number; count: number; label: string;
  lastCollectedAt: string | null; cadenceMinutes: number | null; sources: string[];
  trend: Trend | null; maxScore: number | null; nextDate: string | null; demo: boolean;
};

export type GlobeFilters = {
  window: "24h" | "7d" | "30d" | "12m" | "tudo";
  trend: Trend | "todas";
  offerType: "todos" | "infoproduto" | "fisico";
  category: string | "todas";
  datesWithinDays: 7 | 30 | 60;
  country: string;
  language: string | "todos";
  minScore: number;
  maxScore: number;
};

export const DEFAULT_FILTERS: GlobeFilters = { window: "tudo", trend: "todas", offerType: "todos", category: "todas", datesWithinDays: 60, country: "", language: "todos", minScore: 0, maxScore: 100 };

const WINDOW_MIN: Record<GlobeFilters["window"], number | null> = { "24h": 1440, "7d": 10080, "30d": 43200, "12m": 525600, tudo: null };

export function dominantTrend(up: number, stable: number, down: number): Trend | null {
  if (up + stable + down === 0) return null;
  if (up > stable && up > down) return "alta";
  if (down > stable && down > up) return "baixa";
  return "estavel";
}

export function trendColor(trend: Trend | null): PointColor {
  return trend === "alta" ? "verde" : trend === "baixa" ? "azul" : "prata";
}

export function daysUntil(dateIso: string, now: Date): number {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = dateIso.split("-").map(Number);
  return Math.round((Date.UTC(y!, (m ?? 1) - 1, d ?? 1) - today) / 86_400_000);
}

/** Offer type normalization: anything digital counts as infoproduto, everything else physical. */
export function offerKind(offerType: string): "infoproduto" | "fisico" {
  return /info|digital|curso|ebook|mentoria|assinatura|course/i.test(offerType) ? "infoproduto" : "fisico";
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function withinWindow(iso: string | null, filters: GlobeFilters, now: Date): boolean {
  const limit = WINDOW_MIN[filters.window];
  if (!limit) return true;
  if (!iso) return false;
  return (now.getTime() - new Date(iso).getTime()) / 60_000 <= limit;
}

export type BuildInput = { rows: GlobeViewRow[]; offers: RadarOffer[]; countries: CountryRef[]; layers: Set<LayerId>; filters: GlobeFilters; now: Date };
export type BuildResult = { points: GlobePoint[]; stale: GlobePoint[]; offersWithoutCountry: number; hiddenByFilters: number };

/** Country-context layers (World Bank): size by value; returns null when the value is missing — never zero-filled. */
export function contextValue(layer: "renda" | "internet", value: number | null): { size: number; label: string } | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  if (layer === "internet") return { size: clamp(value / 100, 0.25, 1), label: `${value.toFixed(0)}% usa internet` };
  // log scale: ~US$500 → 0.25, ~US$100k → 1
  const size = clamp((Math.log10(Math.max(value, 1)) - 2.7) / 2.3, 0.25, 1);
  return { size, label: `US$ ${Math.round(value).toLocaleString("pt-BR")}/habitante por ano` };
}

export function buildGlobePoints(input: BuildInput): BuildResult {
  const { rows, offers, countries, layers, filters, now } = input;
  const byIso = new Map(countries.map((c) => [c.iso2, c]));
  const countryOk = (iso: string) => {
    const c = byIso.get(iso);
    if (filters.country && !(`${iso} ${c?.name_pt ?? ""}`.toLowerCase().includes(filters.country.trim().toLowerCase()))) return false;
    if (filters.language !== "todos" && !(c?.languages ?? []).includes(filters.language)) return false;
    return true;
  };
  const points: GlobePoint[] = [];
  const stale: GlobePoint[] = [];
  let hidden = 0;

  for (const info of LAYERS) {
    if (!layers.has(info.id) || !info.viewLayer) continue;
    for (const r of rows.filter((x) => x.layer === info.viewLayer)) {
      const f = freshness({ lastCollectedAt: r.last_collected_at, cadenceMinutes: r.cadence_minutes, sourceSlug: r.sources[0], now });
      const trend = dominantTrend(r.trend_up, r.trend_stable, r.trend_down);
      let color: PointColor = trendColor(trend);
      let size = clamp(0.35 + r.signals / 20, 0.35, 1);
      let label = `${r.signals} sinal(is)`;
      if (info.id === "datas") {
        const days = r.next_date ? daysUntil(r.next_date, now) : null;
        if (days == null || days > filters.datesWithinDays || days < 0) { hidden++; continue; }
        color = days <= 14 ? "ambar" : "prata";
        size = clamp(1 - days / 60, 0.3, 1);
        label = days === 0 ? "feriado hoje" : `próximo feriado em ${days} dia(s)`;
      }
      if (info.id === "renda" || info.id === "internet") {
        const v = contextValue(info.id, r.value_num ?? null);
        if (!v) { hidden++; continue; }
        color = "prata"; size = v.size; label = `${v.label}${r.value_window ? ` · ${r.value_window}` : ""}`;
      }
      const ctx = info.id === "datas" || info.id === "renda" || info.id === "internet";
      if (filters.trend !== "todas" && !ctx && trend !== filters.trend) { hidden++; continue; }
      if (!countryOk(r.iso2) || !withinWindow(r.last_collected_at, filters, now)) { hidden++; continue; }
      const p: GlobePoint = { key: `${info.id}:${r.iso2}`, layer: info.id, iso2: r.iso2, name: r.name_pt, lat: r.lat, lng: r.lng, color, size, brightness: f.brightness, count: r.signals, label, lastCollectedAt: r.last_collected_at, cadenceMinutes: r.cadence_minutes, sources: r.sources, trend, maxScore: null, nextDate: r.next_date, demo: false };
      if (f.state === "desatualizado") stale.push(p); else points.push(p);
    }
  }

  let offersWithoutCountry = 0;
  if (layers.has("ofertas")) {
    const groups = new Map<string, RadarOffer[]>();
    for (const o of offers) {
      const iso = o.countryCode?.toUpperCase();
      if (!iso || !byIso.has(iso)) { offersWithoutCountry++; continue; }
      if (filters.offerType !== "todos" && offerKind(o.offerType) !== filters.offerType) { hidden++; continue; }
      if (filters.category !== "todas" && o.category !== filters.category) { hidden++; continue; }
      if (filters.trend !== "todas" && o.trend !== filters.trend) { hidden++; continue; }
      if (o.score != null && (o.score < filters.minScore || o.score > filters.maxScore)) { hidden++; continue; }
      if (o.score == null && filters.minScore > 0) { hidden++; continue; }
      if (!withinWindow(o.lastSeenAt, filters, now) || !countryOk(iso)) { hidden++; continue; }
      groups.set(iso, [...(groups.get(iso) ?? []), o]);
    }
    for (const [iso, list] of groups) {
      const c = byIso.get(iso)!;
      const scores = list.map((o) => o.score).filter((s): s is number => s != null);
      const maxScore = scores.length ? Math.max(...scores) : null;
      const trend = dominantTrend(list.filter((o) => o.trend === "alta").length, list.filter((o) => o.trend === "estavel").length, list.filter((o) => o.trend === "baixa").length);
      const last = list.map((o) => o.lastSeenAt).sort().at(-1) ?? null;
      points.push({ key: `ofertas:${iso}`, layer: "ofertas", iso2: iso, name: c.name_pt, lat: c.lat, lng: c.lng, color: trendColor(trend), size: maxScore != null ? clamp(maxScore / 100, 0.3, 1) : 0.3, brightness: 1, count: list.length, label: `${list.length} oferta(s)${maxScore != null ? ` · nota máx. ${Math.round(maxScore)}` : " · sem nota ainda"}`, lastCollectedAt: last, cadenceMinutes: null, sources: ["market_radar_offers"], trend, maxScore, nextDate: null, demo: false });
    }
  }

  // Never draw more than one point per country+layer, biggest first (keeps the globe readable).
  points.sort((a, b) => b.size - a.size || a.iso2.localeCompare(b.iso2));
  return { points, stale, offersWithoutCountry, hiddenByFilters: hidden };
}

export type PerformanceMode = "completo" | "reduzido" | "desligado";
export const POINT_LIMIT: Record<PerformanceMode, number> = { completo: 400, reduzido: 150, desligado: 0 };

export function limitPoints(points: GlobePoint[], mode: PerformanceMode): GlobePoint[] {
  return points.slice(0, POINT_LIMIT[mode]);
}

export function performanceModeFromEffects(effects: "full" | "reduced" | "off", prefersReducedMotion: boolean): PerformanceMode {
  if (effects === "off") return "desligado";
  if (effects === "reduced" || prefersReducedMotion) return "reduzido";
  return "completo";
}

/** WebGL check without false negatives: tries webgl2, webgl and experimental-webgl before giving up. */
export function detectWebGL(getContext: (kind: string) => unknown): "webgl2" | "webgl" | "experimental-webgl" | null {
  for (const kind of ["webgl2", "webgl", "experimental-webgl"] as const) {
    try { if (getContext(kind)) return kind; } catch { /* try the next one */ }
  }
  return null;
}

/** Fictitious points for Demonstration Mode only. Always rendered with the DEMONSTRAÇÃO watermark, never with real data. */
export const DEMO_POINTS: GlobePoint[] = [
  ["BR", "Brasil", -10, -55, "verde", 0.95, "Exemplo: 6 ofertas em alta"],
  ["US", "Estados Unidos", 38, -97, "verde", 0.85, "Exemplo: 4 ofertas em alta"],
  ["PT", "Portugal", 39.5, -8, "prata", 0.6, "Exemplo: 2 ofertas estáveis"],
  ["MX", "México", 23, -102, "ambar", 0.7, "Exemplo: data comemorativa em 9 dias"],
  ["ES", "Espanha", 40, -4, "prata", 0.5, "Exemplo: 1 oferta estável"],
  ["DE", "Alemanha", 51, 9, "azul", 0.45, "Exemplo: 2 ofertas em baixa"],
  ["GB", "Reino Unido", 54, -2, "verde", 0.65, "Exemplo: 3 ofertas em alta"],
  ["AR", "Argentina", -34, -64, "ambar", 0.55, "Exemplo: data comemorativa em 4 dias"],
  ["JP", "Japão", 36, 138, "prata", 0.4, "Exemplo: 1 sinal de atenção"],
  ["IN", "Índia", 20, 77, "verde", 0.75, "Exemplo: 5 ofertas em alta"],
  ["AU", "Austrália", -27, 133, "azul", 0.4, "Exemplo: 1 oferta em baixa"],
  ["ZA", "África do Sul", -29, 24, "prata", 0.35, "Exemplo: 1 sinal de atenção"],
].map(([iso2, name, lat, lng, color, size, label]) => ({
  key: `demo:${iso2}`, layer: "ofertas" as LayerId, iso2: iso2 as string, name: name as string, lat: lat as number, lng: lng as number,
  color: color as PointColor, size: size as number, brightness: 1, count: 0, label: label as string, lastCollectedAt: null,
  cadenceMinutes: null, sources: ["demonstracao"], trend: null, maxScore: null, nextDate: null, demo: true,
}));

/** Real and demo points are never combined on the same screen. */
export function pointsForMode(real: GlobePoint[], demoMode: boolean): GlobePoint[] {
  return demoMode ? DEMO_POINTS : real.filter((p) => !p.demo);
}

/** F5: a point pulses only when its data really arrived in the last few minutes (never for demo or old data). */
export const PULSE_WINDOW_MINUTES = 10;
export function freshPulseKeys(points: GlobePoint[], now: Date, windowMinutes = PULSE_WINDOW_MINUTES): Set<string> {
  const out = new Set<string>();
  for (const p of points) {
    if (p.demo || !p.lastCollectedAt) continue;
    const age = (now.getTime() - new Date(p.lastCollectedAt).getTime()) / 60_000;
    if (age >= 0 && age <= windowMinutes) out.add(p.key);
  }
  return out;
}
