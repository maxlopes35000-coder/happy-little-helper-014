export type DemandEvidenceKind = "real_volume" | "trend" | "pain" | "social_signal" | "competition";
export type DemandSource = "google_keyword_planner" | "google_search_console" | "bing_webmaster" | "google_trends" | "google_autocomplete" | "amazon_suggest" | "youtube_data_api" | "reddit_api" | "pinterest_trends" | "tiktok_creative_center" | "offer_harvester";
export type DemandEvidence = { kind: DemandEvidenceKind; source: DemandSource; value: number | string; evidenceStatus: "OBSERVED" | "ESTIMATED" | "DEMO"; collectedAt: string };

export type DemandOpportunity = {
  niche: string;
  country: string;
  realVolume: DemandEvidence[];
  trends: DemandEvidence[];
  painSignals: DemandEvidence[];
  socialSignals: DemandEvidence[];
  competition: DemandEvidence[];
  offerMatches: string[];
};

const REAL_VOLUME_SOURCES = new Set<DemandSource>(["google_keyword_planner", "google_search_console", "bing_webmaster"]);
const TREND_SOURCES = new Set<DemandSource>(["google_trends", "google_autocomplete", "amazon_suggest"]);

export function classifyDemandEvidence(source: DemandSource): DemandEvidenceKind {
  if (REAL_VOLUME_SOURCES.has(source)) return "real_volume";
  if (TREND_SOURCES.has(source)) return "trend";
  if (source === "reddit_api") return "pain";
  if (source === "youtube_data_api" || source === "pinterest_trends" || source === "tiktok_creative_center") return "social_signal";
  return "competition";
}

export function validateDemandEvidence(evidence: DemandEvidence): boolean {
  if (evidence.evidenceStatus !== "OBSERVED" || Number.isNaN(Date.parse(evidence.collectedAt))) return false;
  const expectedKind = classifyDemandEvidence(evidence.source);
  if (evidence.kind !== expectedKind) return false;
  if (typeof evidence.value === "number") return Number.isFinite(evidence.value) && evidence.value >= 0;
  return typeof evidence.value === "string" && evidence.value.trim().length > 0;
}

export function splitDemandSignals(evidence: DemandEvidence[]) {
  return evidence.reduce((acc, item) => {
    const bucket = classifyDemandEvidence(item.source);
    acc[bucket].push(item);
    return acc;
  }, { real_volume: [] as DemandEvidence[], trend: [] as DemandEvidence[], pain: [] as DemandEvidence[], social_signal: [] as DemandEvidence[], competition: [] as DemandEvidence[] });
}

export function buildDemandOpportunity(niche: string, country: string, evidence: DemandEvidence[], offerMatches: string[] = []): DemandOpportunity {
  if (!niche.trim() || !/^[A-Z]{2}$/.test(country.trim().toUpperCase())) throw new Error("Demand Finder requires niche and ISO country code");
  const valid = evidence.filter(validateDemandEvidence);
  const split = splitDemandSignals(valid);
  return { niche: niche.trim(), country: country.trim().toUpperCase(), realVolume: split.real_volume, trends: split.trend, painSignals: split.pain, socialSignals: split.social_signal, competition: split.competition, offerMatches: [...new Set(offerMatches.filter(Boolean))] };
}

export function hasValidatedOpportunity(opportunity: DemandOpportunity): boolean {
  return opportunity.realVolume.length > 0 && (opportunity.painSignals.length > 0 || opportunity.socialSignals.length > 0) && opportunity.offerMatches.length > 0;
}

export function demandSourcePolicy(): Record<DemandSource, "official" | "trend_only" | "internal"> {
  return {
    google_keyword_planner: "official",
    google_search_console: "official",
    bing_webmaster: "official",
    google_trends: "trend_only",
    google_autocomplete: "trend_only",
    amazon_suggest: "trend_only",
    youtube_data_api: "official",
    reddit_api: "official",
    pinterest_trends: "official",
    tiktok_creative_center: "official",
    offer_harvester: "internal",
  };
}


export type DemandConnectionState = "connected" | "not_connected" | "error" | "syncing";
export type DemandProviderStatus = { source: DemandSource; state: DemandConnectionState; checkedAt: string; detail: string };

export function createDemandProviderStatus(
  source: DemandSource,
  state: DemandConnectionState,
  detail: string,
  checkedAt = new Date().toISOString(),
): DemandProviderStatus {
  return { source, state, detail, checkedAt };
}

export function emptyDemandOpportunity(niche: string, country: string): DemandOpportunity {
  return buildDemandOpportunity(niche, country, [], []);
}
