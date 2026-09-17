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

/** Only observed or explicitly sourced estimated signals may enter operational ranking. Demo data is never operational. */
export function rankMarketOpportunities(items: MarketOpportunity[]): MarketOpportunity[] {
  const weight: Record<MarketHeatLevel, number> = { very_high: 4, high: 3, medium: 2, low: 1 };
  return items
    .filter((item) => item.evidenceStatus !== "demo")
    .sort((a, b) => weight[b.heat] - weight[a.heat]);
}

export function buildProductAngles(signal: Pick<MarketOpportunity, "productAngles" | "formats">) {
  return signal.productAngles.flatMap((angle) => signal.formats.map((format) => ({ angle, format })));
}

/**
 * Public-research snapshot used by the radar UI until authorized live sources are connected.
 * Values are intentionally descriptive/estimated; missing countries stay out of the score.
 */
export const PUBLIC_MARKET_SNAPSHOT: MarketOpportunity[] = [
  {
    id: "global-commerce-2026",
    countryCode: "GLOBAL",
    region: "Global",
    heat: "very_high",
    demandSignal: "Global ecommerce projected around US$6.8T in 2026.",
    productAngles: ["ecommerce", "digital products", "social commerce"],
    formats: ["store", "course", "bundle"],
    evidenceStatus: "estimated",
    source: "Worldpay / The Paypers Global Ecommerce Report 2026",
    sourceUrl: "https://www.worldpay.com/global-ecommerce-report",
    updatedAt: "2026-09-16",
    confidence: 86,
    evidence: ["2025 ecommerce estimated at US$6.42T", "2026 projection around US$6.8T"],
  },
  {
    id: "apac-commerce-2026",
    countryCode: "APAC",
    region: "Asia-Pacific",
    heat: "very_high",
    demandSignal: "APAC represented almost 55% of global ecommerce revenue in 2025 in NIQ's analysis.",
    productAngles: ["social commerce", "live commerce", "quick commerce"],
    formats: ["store", "creator offer", "subscription"],
    evidenceStatus: "estimated",
    source: "NIQ — The Commerce Revolution 2026",
    sourceUrl: "https://nielseniq.com/global/en/insights/report/2026/commerce-trends-intelligence/",
    updatedAt: "2026-04-27",
    confidence: 84,
    evidence: ["APAC nearly 55% of global ecommerce revenue in 2025", "live/social/quick commerce highlighted as mature connected channels"],
  },
  {
    id: "us-retail-media-2026",
    countryCode: "US",
    region: "North America",
    heat: "very_high",
    demandSignal: "US retail media ad spend estimated at US$107.6B for 2026.",
    productAngles: ["retail media", "performance marketing", "commerce analytics"],
    formats: ["service", "dashboard", "store"],
    evidenceStatus: "estimated",
    source: "NIQ — The Commerce Revolution 2026",
    sourceUrl: "https://nielseniq.com/global/en/insights/report/2026/commerce-trends-intelligence/",
    updatedAt: "2026-04-27",
    confidence: 87,
    evidence: ["US retail media spend estimated at US$107.6B in 2026"],
  },
  {
    id: "uk-retail-media-2026",
    countryCode: "GB",
    region: "Europe",
    heat: "high",
    demandSignal: "UK retail media spend projected at £4.8B in 2026 with more than 28 active networks cited by NIQ.",
    productAngles: ["retail media", "measurement", "commerce intelligence"],
    formats: ["service", "software", "report"],
    evidenceStatus: "estimated",
    source: "NIQ — The Commerce Revolution 2026",
    sourceUrl: "https://nielseniq.com/global/en/insights/report/2026/commerce-trends-intelligence/",
    updatedAt: "2026-04-27",
    confidence: 82,
    evidence: ["UK retail media projected at £4.8B in 2026", "more than 28 active retail media networks cited"],
  },
  {
    id: "india-quick-commerce-2026",
    countryCode: "IN",
    region: "South Asia",
    heat: "high",
    demandSignal: "NIQ cites a 10% CAGR through 2030 for India's quick-commerce market and strong retail-media use.",
    productAngles: ["quick commerce", "retail media", "AI targeting"],
    formats: ["store", "service", "software"],
    evidenceStatus: "estimated",
    source: "NIQ — The Commerce Revolution 2026",
    sourceUrl: "https://nielseniq.com/global/en/insights/report/2026/commerce-trends-intelligence/",
    updatedAt: "2026-04-27",
    confidence: 78,
    evidence: ["10% CAGR through 2030 cited for India quick commerce", "AI prediction and CRM integration highlighted"],
  },
  {
    id: "south-korea-commerce-2026",
    countryCode: "KR",
    region: "East Asia",
    heat: "high",
    demandSignal: "South Korea had the highest FMCG online penetration cited by NIQ at 42%.",
    productAngles: ["online retail", "recommendation systems", "retail media"],
    formats: ["store", "subscription", "software"],
    evidenceStatus: "estimated",
    source: "NIQ — The Commerce Revolution 2026",
    sourceUrl: "https://nielseniq.com/global/en/insights/report/2026/commerce-trends-intelligence/",
    updatedAt: "2026-04-27",
    confidence: 80,
    evidence: ["42% FMCG online penetration cited for South Korea"],
  },
];

export const RADAR_MARKET_COVERAGE = ["BR", "PT", "US", "CA", "MX", "ES", "FR", "DE", "GB", "LATAM", "EUROPE", "GLOBAL"] as const;
