export type MarketEvidenceStatus = "observed" | "estimated" | "demo";
export type MarketSyncStatus = "live" | "stale" | "syncing" | "error" | "not_connected";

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
  sourceUrl?: string;
  analysisStartedAt?: string;
  collectedAt?: string;
  updatedAt?: string;
  nextRefreshAt?: string;
  confidence?: number;
  evidenceStatus: MarketEvidenceStatus;
  syncStatus?: MarketSyncStatus;
  syncError?: string;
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

/** Calculates an explainable opportunity score from supplied signals only. */
export function scoreMarketSignal(signal: MarketSignal): MarketRadarResult {
  const factors: Array<[number | undefined, number]> = [
    [signal.demand, 0.18], [signal.trend, 0.14],
    [signal.competition === undefined ? undefined : 100 - signal.competition, 0.14],
    [signal.growth, 0.12], [signal.seasonality, 0.08], [signal.adActivity, 0.10],
    [signal.searchInterest, 0.10], [signal.revenueSignals, 0.14],
  ];
  const available = factors.filter(([value]) => Number.isFinite(value));
  if (available.length === 0) return {
    score: null, evidenceStatus: signal.evidenceStatus, confidence: signal.confidence ?? null,
    source: signal.source ?? null, updatedAt: signal.updatedAt ?? null,
    reason: "Dados insuficientes para calcular uma oportunidade confiável.",
  };
  const weightTotal = available.reduce((sum, [, weight]) => sum + weight, 0);
  const weighted = available.reduce((sum, [value, weight]) => sum + (value as number) * weight, 0);
  return {
    score: Math.round(clamp(weighted / weightTotal)), evidenceStatus: signal.evidenceStatus,
    confidence: signal.confidence ?? null, source: signal.source ?? null,
    updatedAt: signal.updatedAt ?? null,
    reason: "Score calculado exclusivamente a partir dos sinais disponíveis.",
  };
}

export function summarizeRadarSignals(signals: MarketSignal[]) {
  const usable = signals.filter((signal) => scoreMarketSignal(signal).score !== null);
  const byEvidence = usable.reduce<Record<MarketEvidenceStatus, number>>((acc, signal) => {
    acc[signal.evidenceStatus] += 1;
    return acc;
  }, { observed: 0, estimated: 0, demo: 0 });
  return { total: signals.length, usable: usable.length, byEvidence };
}

/** Freshness is metadata only; it never upgrades estimated/demo into observed. */
export function getMarketFreshness(signal: Pick<MarketSignal, "collectedAt" | "updatedAt" | "nextRefreshAt" | "syncStatus">): MarketSyncStatus {
  if (signal.syncStatus === "error" || signal.syncStatus === "not_connected" || signal.syncStatus === "syncing") return signal.syncStatus;
  const timestamp = signal.updatedAt ?? signal.collectedAt;
  if (!timestamp) return "not_connected";
  const time = Date.parse(timestamp);
  if (!Number.isFinite(time)) return "error";
  if (signal.nextRefreshAt && Date.now() > Date.parse(signal.nextRefreshAt)) return "stale";
  return "live";
}
