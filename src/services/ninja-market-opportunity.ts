export type MarketHeatLevel = "low" | "medium" | "high" | "very_high";

export type MarketOpportunity = {
  id: string;
  countryCode: string;
  region: string;
  city?: string;
  heat: MarketHeatLevel;
  demandSignal: string;
  seasonalSignal?: string;
  productAngles: string[];
  formats: string[];
  evidenceStatus: "observed" | "estimated" | "demo";
};

/** Real signals must come from persisted, authorized sources. This module never fabricates measurements. */
export function rankMarketOpportunities(items: MarketOpportunity[]): MarketOpportunity[] {
  const weight: Record<MarketHeatLevel, number> = { very_high: 4, high: 3, medium: 2, low: 1 };
  return [...items].sort((a, b) => weight[b.heat] - weight[a.heat]);
}

export function buildProductAngles(signal: Pick<MarketOpportunity, "productAngles" | "formats">) {
  return signal.productAngles.flatMap((angle) => signal.formats.map((format) => ({ angle, format })));
}
