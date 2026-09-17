export type MarketHeatLevel = "low" | "medium" | "high" | "very_high";

export type MarketEvidenceStatus = "observed" | "estimated" | "demo";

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
  evidenceStatus: MarketEvidenceStatus;
  source?: string;
  sourceUrl?: string;
  updatedAt?: string;
  confidence?: number;
  evidence?: string[];
};

/** Only observed signals may enter operational ranking. Estimated and demo samples are non-operational. */
export function rankMarketOpportunities(items: MarketOpportunity[]): MarketOpportunity[] {
  const weight: Record<MarketHeatLevel, number> = { very_high: 4, high: 3, medium: 2, low: 1 };
  return items.filter((item) => item.evidenceStatus === "observed").sort((a, b) => weight[b.heat] - weight[a.heat]);
}

export function buildProductAngles(signal: Pick<MarketOpportunity, "productAngles" | "formats">) {
  return signal.productAngles.flatMap((angle) => signal.formats.map((format) => ({ angle, format })));
}

/** No fabricated market snapshot is shipped into the operational product. Live connected sources must supply observed evidence. */
export const PUBLIC_MARKET_SNAPSHOT: MarketOpportunity[] = [];

export const RADAR_MARKET_COVERAGE = ["BR", "PT", "US", "CA", "MX", "ES", "FR", "DE", "GB", "LATAM", "EUROPE", "GLOBAL"] as const;
