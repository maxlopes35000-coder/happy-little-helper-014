import type { SaturationConfig } from "../meta-ad-library-intelligence";
import { buildGeoDemandIndex, type GeoDemandRow } from "./geo-demand-index";
import { collectSignals, type CollectedSignal, type EngineObservation, type EngineOffer } from "./market-signal-collector";
import { calcularOpportunityScore } from "./opportunity-scorer";
import { matchSeasonality, type SeasonalMatch } from "./seasonality-matcher";
import { classifyTrend } from "./trend-classifier";
import type { PesoCriterio, ResultadoOportunidade, SinalMercado, TrendLabel } from "./types";

export type OfferIntelligence = {
  newSignals: CollectedSignal[];
  score: (ResultadoOportunidade & { trend: TrendLabel; trendBasis: string; seasonal: SeasonalMatch[] }) | null;
  geo: GeoDemandRow[];
};

/**
 * Pure pipeline for one offer: collect → (stored + new) normalized signals → score →
 * trend + seasonality → geo index. Returns score null when there is no real signal.
 */
export function computeOfferIntelligence(input: {
  offer: EngineOffer;
  observations: EngineObservation[];
  storedSignals: SinalMercado[];
  weights: PesoCriterio[];
  now?: Date;
  saturation?: Partial<SaturationConfig>;
  seasonalWindowDays?: number;
}): OfferIntelligence {
  const now = input.now ?? new Date();
  const newSignals = collectSignals(input.offer, input.observations, input.saturation);
  const all: SinalMercado[] = [...input.storedSignals, ...newSignals];
  const result = calcularOpportunityScore(all, input.weights, input.offer.id, now);
  if (result.opportunityScore === null) return { newSignals, score: null, geo: [] };

  const trend = classifyTrend(
    input.observations
      .filter((o) => o.evidenceStatus === "OBSERVADO")
      .map((o) => ({
        observedAt: o.observedAt,
        evidenceStatus: "OBSERVADO" as const,
        source: o.source,
        ...(o.adAgeDays !== null ? { adAgeDays: Number(o.adAgeDays) } : {}),
        ...(o.demandValue !== null ? { demandValue: Number(o.demandValue) } : {}),
      })),
  );
  const seasonal = matchSeasonality({ offerName: input.offer.offerName, countryCode: input.offer.countryCode }, now, input.seasonalWindowDays);
  return {
    newSignals,
    score: { ...result, trend: trend.trend, trendBasis: trend.basis, seasonal },
    geo: buildGeoDemandIndex(all, input.offer.countryCode, input.weights),
  };
}
