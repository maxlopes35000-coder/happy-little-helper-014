import type { GeoDemandPoint } from "@/services/global-intelligence/geo-demand-index";
import type { SeasonalMatch } from "@/services/global-intelligence/seasonality-matcher";

/** Minimal offer shape the Radar 360 overview needs (matches RadarOfferScore from global-intelligence-data). */
export type RadarOfferInput = {
  id: string;
  offerName: string;
  countryCode: string | null;
  score: {
    value: number;
    trend: "alta" | "estavel" | "baixa";
    seasonal: SeasonalMatch[];
    calculatedAt: string;
  } | null;
};

export type HeatBand = "muito_quente" | "quente" | "morno" | "frio";

/** Reading bands over the precomputed 0–100 country index. Display grouping only — never changes the index. */
export function heatBand(intensity: number): HeatBand {
  if (intensity >= 75) return "muito_quente";
  if (intensity >= 50) return "quente";
  if (intensity >= 25) return "morno";
  return "frio";
}

export type RadarOverview = {
  offersInRadar: number;
  offersScored: number;
  countriesWithIndex: number;
  lastCalculatedAt: string | null;
  countries: Array<GeoDemandPoint & { band: HeatBand }>;
  bandCounts: Record<HeatBand, number>;
  trendCounts: { alta: number; estavel: number; baixa: number; sem_nota: number };
  topOffers: Array<{ id: string; offerName: string; countryCode: string | null; value: number; trend: "alta" | "estavel" | "baixa" }>;
  upcomingSeasonal: Array<SeasonalMatch & { offers: number }>;
};

/** Pure aggregation of already-calculated rows (geo_demand_index + opportunity_scores). No estimation, no filling gaps. */
export function buildRadarOverview(geo: GeoDemandPoint[], offers: RadarOfferInput[], seasonalLimit = 6, topLimit = 5): RadarOverview {
  const countries = [...geo]
    .filter((g) => Number.isFinite(g.intensity))
    .sort((a, b) => b.intensity - a.intensity)
    .map((g) => ({ ...g, band: heatBand(g.intensity) }));

  const bandCounts: Record<HeatBand, number> = { muito_quente: 0, quente: 0, morno: 0, frio: 0 };
  for (const c of countries) bandCounts[c.band] += 1;

  const trendCounts = { alta: 0, estavel: 0, baixa: 0, sem_nota: 0 };
  let lastCalculatedAt: string | null = null;
  const seasonal = new Map<string, SeasonalMatch & { offers: number }>();

  for (const offer of offers) {
    if (!offer.score) { trendCounts.sem_nota += 1; continue; }
    trendCounts[offer.score.trend] += 1;
    if (!lastCalculatedAt || offer.score.calculatedAt > lastCalculatedAt) lastCalculatedAt = offer.score.calculatedAt;
    for (const m of offer.score.seasonal) {
      if (m.daysUntil < 0) continue;
      const key = `${m.country}|${m.event}|${m.date}`;
      const cur = seasonal.get(key);
      if (cur) cur.offers += 1;
      else seasonal.set(key, { ...m, offers: 1 });
    }
  }

  const topOffers = offers
    .filter((o): o is RadarOfferInput & { score: NonNullable<RadarOfferInput["score"]> } => o.score !== null && Number.isFinite(o.score.value))
    .sort((a, b) => b.score.value - a.score.value)
    .slice(0, topLimit)
    .map((o) => ({ id: o.id, offerName: o.offerName, countryCode: o.countryCode, value: o.score.value, trend: o.score.trend }));

  return {
    offersInRadar: offers.length,
    offersScored: offers.length - trendCounts.sem_nota,
    countriesWithIndex: countries.length,
    lastCalculatedAt,
    countries,
    bandCounts,
    trendCounts,
    topOffers,
    upcomingSeasonal: [...seasonal.values()].sort((a, b) => a.daysUntil - b.daysUntil).slice(0, seasonalLimit),
  };
}
