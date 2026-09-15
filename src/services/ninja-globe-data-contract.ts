export type GlobeEvidenceStatus = "observed" | "estimated" | "demo";

export type GlobeRegionSignal = {
  countryCode: string;
  regionCode: string;
  regionName: string;
  latitude: number;
  longitude: number;
  salesCount: number;
  revenueCents: number;
  heatScore: number;
  evidenceStatus: GlobeEvidenceStatus;
  observedAt: string | null;
};

export function normalizeHeatScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function classifyHeat(score: number): "low" | "medium" | "high" | "very_high" {
  const normalized = normalizeHeatScore(score);
  if (normalized >= 80) return "very_high";
  if (normalized >= 60) return "high";
  if (normalized >= 35) return "medium";
  return "low";
}

/** Privacy-safe aggregate: the UI receives region totals, never individual buyer records. */
export function aggregateRegionSignals(rows: GlobeRegionSignal[]): GlobeRegionSignal[] {
  const grouped = new Map<string, GlobeRegionSignal>();
  for (const row of rows) {
    const key = `${row.countryCode}:${row.regionCode}`;
    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, { ...row, heatScore: normalizeHeatScore(row.heatScore) });
      continue;
    }
    existing.salesCount += row.salesCount;
    existing.revenueCents += row.revenueCents;
    existing.heatScore = Math.max(existing.heatScore, normalizeHeatScore(row.heatScore));
    if (row.observedAt && (!existing.observedAt || row.observedAt > existing.observedAt)) existing.observedAt = row.observedAt;
  }
  return [...grouped.values()];
}
