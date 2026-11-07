/**
 * A3 — "Globo com a Terra real" data contract (pure). Prepares exactly what the future <GlobeTerraReal />
 * component receives: one marker per country with a real signal, real arcs only, pulses only for data that
 * truly arrived, and the bridge between world-atlas shapes (ISO numeric id) and the platform country (name_pt).
 * Nothing here invents a value: no row → no marker, no event → no arc.
 */
import type { CountryRef, GlobePoint } from "./globe-points";

export type GlobeLook = "terra" | "noite" | "prata";
export type GlobeQuality = "completo" | "reduzido";
export type TerraTrend = "alta" | "estavel" | "baixa" | "atencao";

export type TerraPonto = {
  iso2: string; lat: number; lng: number;
  /** 0..1 — score/100 when an offer has a score; otherwise the signal-volume size (see valorOrigem). */
  valor: number;
  valorOrigem: "nota" | "volume_sinais";
  tendencia: TerraTrend;
  /** Minutes since the last collection; null when the source has no timestamp (marker shown as old). */
  frescorMin: number | null;
  rotulo?: string;
  demo: boolean;
};

export type TerraArco = { id: string; de: [number, number]; para: [number, number] };

/** Texture files served from /public/texturas (NASA imagery shipped in the MIT three-globe examples). */
export const GLOBE_TEXTURE_PATHS = {
  dia: "/texturas/earth-blue-marble.jpg",
  noite: "/texturas/earth-night.jpg",
  agua: "/texturas/earth-water.png",
} as const;

/** Marker colors (never red). */
export const TERRA_MARKER_HEX: Record<TerraTrend, string> = {
  alta: "#2FBF71", atencao: "#FF9F1C", baixa: "#9FD8FF", estavel: "#C9CED6",
};

/** Opacity by data age: <15 min 100%, ≤2 h 80%, ≤24 h 55%, older (or unknown) 28% and grey. */
export function freshnessOpacity(frescorMin: number | null): { opacity: number; grey: boolean } {
  if (frescorMin == null || frescorMin < 0) return { opacity: 0.28, grey: true };
  if (frescorMin < 15) return { opacity: 1, grey: false };
  if (frescorMin <= 120) return { opacity: 0.8, grey: false };
  if (frescorMin <= 1440) return { opacity: 0.55, grey: false };
  return { opacity: 0.28, grey: true };
}

/** "AO VIVO" only for data under 15 minutes from a source that refreshes at that pace. */
export function isLive(frescorMin: number | null, cadenceMinutes: number | null): boolean {
  return frescorMin != null && frescorMin >= 0 && frescorMin < 15 && cadenceMinutes != null && cadenceMinutes <= 15;
}

function minutesSince(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.round((now.getTime() - t) / 60_000));
}

function pointTrend(p: GlobePoint): TerraTrend {
  if (p.color === "ambar") return "atencao";
  return p.trend ?? "estavel";
}

const TREND_PRIORITY: Record<TerraTrend, number> = { atencao: 3, alta: 2, baixa: 1, estavel: 0 };

/**
 * One marker per country. Picks the strongest signal among the layers of that country:
 * attention > rising > falling > stable, then the higher value. Freshness = the newest collection.
 * Real and demo points are never merged (callers pass one or the other).
 */
export function toTerraPontos(points: GlobePoint[], now: Date): TerraPonto[] {
  const byIso = new Map<string, GlobePoint[]>();
  for (const p of points) byIso.set(p.iso2, [...(byIso.get(p.iso2) ?? []), p]);
  const out: TerraPonto[] = [];
  for (const [iso2, list] of byIso) {
    const best = [...list].sort((a, b) => TREND_PRIORITY[pointTrend(b)] - TREND_PRIORITY[pointTrend(a)] || b.size - a.size)[0]!;
    const ages = list.map((p) => minutesSince(p.lastCollectedAt, now)).filter((m): m is number => m != null);
    const scored = list.find((p) => p.maxScore != null);
    out.push({
      iso2, lat: best.lat, lng: best.lng,
      valor: scored ? Math.max(0, Math.min(1, scored.maxScore! / 100)) : Math.max(0, Math.min(1, best.size)),
      valorOrigem: scored ? "nota" : "volume_sinais",
      tendencia: pointTrend(best),
      frescorMin: ages.length ? Math.min(...ages) : null,
      rotulo: `${best.name} · ${best.label}`,
      demo: best.demo,
    });
  }
  return out.sort((a, b) => b.valor - a.valor || a.iso2.localeCompare(b.iso2));
}

/** Countries whose data really arrived in the pulse window (pulse keys come from freshPulseKeys). */
export function pulsosFromKeys(points: GlobePoint[], pulseKeys: Set<string>): string[] {
  return [...new Set(points.filter((p) => !p.demo && pulseKeys.has(p.key)).map((p) => p.iso2))].sort();
}

export type PaidSaleWithCountry = { id: string; countryCode: string | null; paidAt: string };

/**
 * Sale arcs: buyer country → the business base country. Without a base country, or without the buyer's
 * country, there is no arc (never a guessed origin or destination).
 */
export function buildSaleArcs(sales: PaidSaleWithCountry[], countries: CountryRef[], baseIso: string | null, now: Date, windowMinutes = 1440): TerraArco[] {
  if (!baseIso) return [];
  const byIso = new Map(countries.map((c) => [c.iso2, c]));
  const base = byIso.get(baseIso.toUpperCase());
  if (!base) return [];
  const arcs: TerraArco[] = [];
  for (const s of sales) {
    const from = s.countryCode ? byIso.get(s.countryCode.toUpperCase()) : undefined;
    const age = minutesSince(s.paidAt, now);
    if (!from || from.iso2 === base.iso2 || age == null || age > windowMinutes) continue;
    arcs.push({ id: `venda:${s.id}`, de: [from.lat, from.lng], para: [base.lat, base.lng] });
  }
  return arcs;
}

/** world-atlas feature as produced by topojson-client `feature(topo, topo.objects.countries).features`. */
export type AtlasFeature = { type: "Feature"; id?: string | number; properties: { name?: string }; geometry: unknown };

export type PaisFeature = {
  type: "Feature";
  /** ISO 3166-1 numeric, 3 digits as text (e.g. "076"), or null when the shape has no code. */
  id: string | null;
  iso2: string | null;
  /** Always the Portuguese name from the platform country list; null when the shape has no match. */
  nome: string | null;
  /** English name from the map file — used only as a technical fallback, never shown in the panel. */
  nomeMapa: string;
  lat: number | null; lng: number | null;
  geometry: unknown;
  properties: { name?: string };
};

export function normalizeIsoNum(id: string | number | undefined | null): string | null {
  if (id == null || id === "") return null;
  const s = String(id).trim();
  return /^\d{1,3}$/.test(s) ? s.padStart(3, "0") : null;
}

/** Joins map shapes with the platform countries through radar_countries.iso_num. */
export function buildPaisFeatures(features: AtlasFeature[], countries: Array<CountryRef & { iso_num?: string | null }>): { features: PaisFeature[]; unmatched: string[] } {
  const byNum = new Map(countries.filter((c) => c.iso_num).map((c) => [c.iso_num!, c]));
  const unmatched: string[] = [];
  const out = features.map((f) => {
    const id = normalizeIsoNum(f.id);
    const c = id ? byNum.get(id) : undefined;
    if (!c) unmatched.push(f.properties.name ?? String(f.id ?? "?"));
    return { type: "Feature" as const, id, iso2: c?.iso2 ?? null, nome: c?.name_pt ?? null, nomeMapa: f.properties.name ?? "", lat: c?.lat ?? null, lng: c?.lng ?? null, geometry: f.geometry, properties: f.properties };
  });
  return { features: out, unmatched };
}

/** Auto quality: reduced on weak CPUs; a measured average under 40 FPS for 3 s also drops to reduced. */
export function initialQuality(pref: "auto" | GlobeQuality, hardwareConcurrency: number | undefined): GlobeQuality {
  if (pref !== "auto") return pref;
  return hardwareConcurrency != null && hardwareConcurrency <= 4 ? "reduzido" : "completo";
}

export function shouldDowngrade(fpsSamples: number[], minFps = 40, windowSeconds = 3): boolean {
  if (fpsSamples.length < windowSeconds) return false;
  const last = fpsSamples.slice(-windowSeconds);
  return last.reduce((a, b) => a + b, 0) / last.length < minFps;
}
