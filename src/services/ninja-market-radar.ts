export type MarketEvidenceStatus = "observed" | "estimated" | "demo";

export type MarketSignal = {
  id: string;
  market: string;
  countryCode: string;
  demand?: number;
  trend?: number;
  competition?: number;
  growth?: number;
  seasonality?: number;
  adActivity?: number;
  searchInterest?: number;
  revenueSignals?: number;
  source?: string;
  updatedAt?: string;
  confidence?: number;
  evidenceStatus: MarketEvidenceStatus;
};

export type MarketRadarResult = {
  score: number | null;
  evidenceStatus: MarketEvidenceStatus;
  confidence: number | null;
  source: string | null;
  updatedAt: string | null;
  reason: string;
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/**
 * Calculates an explainable opportunity score from supplied signals only.
 * Missing signals are never replaced with invented values.
 */
export function scoreMarketSignal(signal: MarketSignal): MarketRadarResult {
  const factors: Array<[number | undefined, number]> = [
    [signal.demand, 0.18],
    [signal.trend, 0.14],
    [signal.competition === undefined ? undefined : 100 - signal.competition, 0.14],
    [signal.growth, 0.12],
    [signal.seasonality, 0.08],
    [signal.adActivity, 0.10],
    [signal.searchInterest, 0.10],
    [signal.revenueSignals, 0.14],
  ];
  const available = factors.filter(([value]) => Number.isFinite(value));

  if (available.length === 0) {
    return {
      score: null,
      evidenceStatus: signal.evidenceStatus,
      confidence: signal.confidence ?? null,
      source: signal.source ?? null,
      updatedAt: signal.updatedAt ?? null,
      reason: "Dados insuficientes para calcular uma oportunidade confiável.",
    };
  }

  const weightTotal = available.reduce((sum, [, weight]) => sum + weight, 0);
  const weighted = available.reduce((sum, [value, weight]) => sum + (value as number) * weight, 0);
  const score = Math.round(clamp(weighted / weightTotal));

  return {
    score,
    evidenceStatus: signal.evidenceStatus,
    confidence: signal.confidence ?? null,
    source: signal.source ?? null,
    updatedAt: signal.updatedAt ?? null,
    reason: "Score calculado exclusivamente a partir dos sinais disponíveis.",
  };
}

export function summarizeRadarSignals(signals: MarketSignal[]) {
  const usable = signals.filter((signal) => scoreMarketSignal(signal).score !== null);
  const byEvidence = usable.reduce<Record<MarketEvidenceStatus, number>>(
    (acc, signal) => {
      acc[signal.evidenceStatus] += 1;
      return acc;
    },
    { observed: 0, estimated: 0, demo: 0 },
  );

  return { total: signals.length, usable: usable.length, byEvidence };
}
