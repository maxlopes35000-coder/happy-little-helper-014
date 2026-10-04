export type RadarTrend = "EM ALTA" | "ESTÁVEL" | "EM BAIXA";

export type RadarObservation = {
  observedAt: string;
  adAgeDays?: number;
  demandValue?: number;
  evidenceStatus: "OBSERVADO" | "ESTIMADO" | "DEMONSTRAÇÃO";
  source: string;
  sourceUrl?: string;
};

export type OfferRecommendation = {
  creative: string;
  audience: string;
  campaign: string;
  evidence: string[];
};

export type RadarOffer = {
  id: string;
  offerKey: string;
  offerName: string;
  offerType: "infoproduto" | "fisico" | "desconhecido";
  countryCode?: string;
  source: string;
  sourceUrl?: string;
  firstSeenAt: string;
  lastSeenAt: string;
  trend: RadarTrend;
  trendScore: number | null;
  trendBasis: string;
  analysisSummary: string | null;
  recommendation: OfferRecommendation | null;
  saturationIndex: number | null;
  saturationStatus: string;
};

const clamp = (n: number) => Math.max(-100, Math.min(100, n));

/**
 * Trend is a change detector, not a private-market popularity score.
 * Positive demand change and longer observed ad lifetime increase the signal;
 * negative changes decrease it. With one observation there is no temporal
 * baseline, so the result remains ESTÁVEL and explicitly says so.
 */
export function calculateOfferTrend(observations: RadarObservation[]): {
  trend: RadarTrend;
  score: number | null;
  basis: string;
} {
  const ordered = [...observations].sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt));
  if (ordered.length < 2) return { trend: "ESTÁVEL", score: null, basis: "SEM_BASE_TEMPORAL" };

  const previous = ordered[ordered.length - 2]!;
  const current = ordered[ordered.length - 1]!;
  const signals: number[] = [];

  if (Number.isFinite(previous.demandValue) && Number.isFinite(current.demandValue) && (previous.demandValue ?? 0) !== 0) {
    signals.push((((current.demandValue as number) - (previous.demandValue as number)) / Math.abs(previous.demandValue as number)) * 100);
  }
  if (Number.isFinite(previous.adAgeDays) && Number.isFinite(current.adAgeDays)) {
    signals.push(Math.max(-100, Math.min(100, ((current.adAgeDays as number) - (previous.adAgeDays as number)) * 5)));
  }
  if (!signals.length) return { trend: "ESTÁVEL", score: null, basis: "SEM_SINAL_TEMPORAL_COMPARÁVEL" };

  const score = clamp(signals.reduce((sum, value) => sum + value, 0) / signals.length);
  return {
    trend: score >= 15 ? "EM ALTA" : score <= -15 ? "EM BAIXA" : "ESTÁVEL",
    score: Math.round(score * 100) / 100,
    basis: signals.length > 1 ? "DEMANDA_E_IDADE_DO_ANÚNCIO" : previous.demandValue !== undefined ? "DEMANDA" : "IDADE_DO_ANÚNCIO",
  };
}

export function buildOfferRecommendation(
  offer: Pick<RadarOffer, "offerName" | "offerType">,
  observations: RadarObservation[],
): OfferRecommendation | null {
  const usable = observations.filter((o) => o.evidenceStatus === "OBSERVADO");
  if (!usable.length) return null;
  const sources = [...new Set(usable.map((o) => o.source))];
  const type = offer.offerType === "fisico" ? "produto físico" : offer.offerType === "infoproduto" ? "infoproduto" : "oferta";
  return {
    creative: `Criativo de demonstração de benefício + prova verificável da oferta, sem copiar o anúncio observado.`,
    audience: `Público relacionado ao interesse/nicho observado; validar segmentação antes de investir.`,
    campaign: `Campanha de teste com orçamento controlado e hipótese clara, usando a tendência apenas como sinal de timing.`,
    evidence: sources.map((source) => `${source}: evidência observada da oferta ${offer.offerName} (${type}).`),
  };
}

export function filterRadarOffers(offers: RadarOffer[], trend?: RadarTrend) {
  return trend ? offers.filter((offer) => offer.trend === trend) : offers;
}
