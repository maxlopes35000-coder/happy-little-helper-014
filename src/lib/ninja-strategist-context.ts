import type { CampaignMetricSnapshot } from "../services/campaign-data-provider";

export type NinjaStrategistContext = {
  product?: {
    id: string;
    name: string;
    category?: string;
    mainBenefit?: string;
  };
  metrics: CampaignMetricSnapshot[];
  generatedAt: string;
  dataStatus: "empty" | "observed";
  metricsFreshness: "empty" | "fresh" | "stale";
  latestMetricAt?: string;
};

/**
 * Builds explicit context for AI consumers without fabricating missing business data.
 */
export function buildNinjaStrategistContext(
  product: NinjaStrategistContext["product"],
  metrics: CampaignMetricSnapshot[] = [],
): NinjaStrategistContext {
  const generatedAt = new Date().toISOString();
  const timestamps = metrics.map((metric) => metric.date).filter(Boolean).sort();
  const latestMetricAt = timestamps.at(-1);
  const ageMs = latestMetricAt ? Date.now() - new Date(latestMetricAt).getTime() : Number.POSITIVE_INFINITY;
  const metricsFreshness = metrics.length === 0
    ? "empty"
    : ageMs <= 48 * 60 * 60 * 1000 ? "fresh" : "stale";

  return {
    product,
    metrics,
    generatedAt,
    dataStatus: metrics.length > 0 ? "observed" : "empty",
    metricsFreshness,
    latestMetricAt,
  };
}
