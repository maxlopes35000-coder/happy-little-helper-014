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
};

/**
 * Builds explicit context for AI consumers without fabricating missing business data.
 */
export function buildNinjaStrategistContext(
  product: NinjaStrategistContext["product"],
  metrics: CampaignMetricSnapshot[] = [],
): NinjaStrategistContext {
  return {
    product,
    metrics,
    generatedAt: new Date().toISOString(),
    dataStatus: metrics.length > 0 ? "observed" : "empty",
  };
}
