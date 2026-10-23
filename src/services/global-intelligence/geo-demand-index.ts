import { calcularOpportunityScore } from "./opportunity-scorer";
import type { MarketSource, PesoCriterio, SinalMercado } from "./types";

export type GeoDemandRow = { countryCode: string; intensity: number; sourcesUsed: MarketSource[]; signalCount: number };

/**
 * GeoDemandIndex — per-country intensity for one offer, computed with the same weighted,
 * gap-aware scorer restricted to that country's signals. Signals without a country use the
 * offer country; if neither exists the signal does not light any country on the globe.
 */
export function buildGeoDemandIndex(signals: SinalMercado[], offerCountry: string | null, weights: PesoCriterio[]): GeoDemandRow[] {
  const byCountry = new Map<string, SinalMercado[]>();
  for (const s of signals) {
    const c = (s.paisCodigo ?? offerCountry ?? "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) continue;
    byCountry.set(c, [...(byCountry.get(c) ?? []), s]);
  }
  const rows: GeoDemandRow[] = [];
  for (const [countryCode, list] of byCountry) {
    const r = calcularOpportunityScore(list, weights);
    if (r.opportunityScore === null) continue;
    rows.push({ countryCode, intensity: r.opportunityScore, sourcesUsed: r.fontesUsadas, signalCount: list.length });
  }
  return rows;
}

export type GeoDemandPoint = { countryCode: string; intensity: number; offers: number; sources: string[]; updatedAt: string | null };

/** Region aggregate read by the globe: strongest offer intensity per country (no live recalculation). */
export function aggregateGeoDemand(rows: Array<{ country_code: string; intensity: number; sources_used: string[]; updated_at: string }>): GeoDemandPoint[] {
  const map = new Map<string, GeoDemandPoint>();
  for (const r of rows) {
    const key = r.country_code.toUpperCase();
    const cur = map.get(key) ?? { countryCode: key, intensity: 0, offers: 0, sources: [], updatedAt: null };
    cur.intensity = Math.max(cur.intensity, Number(r.intensity));
    cur.offers += 1;
    cur.sources = [...new Set([...cur.sources, ...r.sources_used])];
    if (!cur.updatedAt || r.updated_at > cur.updatedAt) cur.updatedAt = r.updated_at;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.intensity - a.intensity);
}
