import type { NinjaStrategistContext } from "../lib/ninja-strategist-context";

export type StrategistRecommendation = {
  type: "hook" | "creative" | "budget" | "diagnostic";
  recommendation: string;
  evidence: string[];
  confidence: "low" | "medium" | "high";
};

/**
 * Produces bounded recommendations only from supplied context.
 * It deliberately returns no fabricated proof, scarcity, or performance claims.
 */
export function buildStrategistRecommendations(
  context: NinjaStrategistContext,
): StrategistRecommendation[] {
  const evidence = [
    context.product ? `Product: ${context.product.name}` : "No product context available",
    `Metrics: ${context.metrics.length} observed snapshot(s)`,
    `Data status: ${context.dataStatus}`,
  ];

  if (context.dataStatus === "empty") {
    return [{
      type: "diagnostic",
      recommendation: "Connect campaign data before making performance-specific optimization decisions.",
      evidence,
      confidence: "low",
    }];
  }

  const clicks = context.metrics.reduce((sum, metric) => sum + metric.clicks, 0);
  const conversions = context.metrics.reduce((sum, metric) => sum + metric.conversions, 0);

  return [{
    type: "diagnostic",
    recommendation: conversions === 0 && clicks > 0
      ? "Review the landing page and offer flow because observed clicks have not yet produced recorded conversions."
      : "Use the observed campaign history as the basis for the next creative and budget experiments.",
    evidence,
    confidence: conversions > 0 ? "medium" : "low",
  }];
}
