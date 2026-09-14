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
    `Metrics freshness: ${context.metricsFreshness}`,
  ];

  if (context.dataStatus === "empty") {
    return [{
      type: "diagnostic",
      recommendation: "Connect campaign data before making performance-specific optimization decisions.",
      evidence,
      confidence: "low",
    }];
  }

  if (context.metricsFreshness === "stale") {
    return [{
      type: "diagnostic",
      recommendation: "Refresh campaign metrics before making budget-scaling decisions; the available data may be outdated.",
      evidence,
      confidence: "low",
    }];
  }

  const clicks = context.metrics.reduce((sum, metric) => sum + metric.clicks, 0);
  const conversions = context.metrics.reduce((sum, metric) => sum + metric.conversions, 0);
  const spend = context.metrics.reduce((sum, metric) => sum + metric.spendCents, 0);
  const ctrSignals = context.metrics.filter((metric) => metric.impressions > 0);
  const ctr = ctrSignals.length > 0
    ? ctrSignals.reduce((sum, metric) => sum + (metric.clicks / metric.impressions), 0) / ctrSignals.length
    : 0;

  const recommendations: StrategistRecommendation[] = [{
    type: "diagnostic",
    recommendation: conversions === 0 && clicks > 0
      ? "Review the landing page and offer flow because observed clicks have not yet produced recorded conversions."
      : "Use the observed campaign history as the basis for the next creative and budget experiments.",
    evidence,
    confidence: conversions > 0 ? "medium" : "low",
  }];

  if (context.product?.mainBenefit) {
    recommendations.push({
      type: "hook",
      recommendation: `Test hooks that communicate the product benefit "${context.product.mainBenefit}" clearly in the opening seconds, without inventing testimonials or scarcity.`,
      evidence: [...evidence, `Observed CTR signal: ${(ctr * 100).toFixed(2)}%`],
      confidence: ctrSignals.length > 0 ? "medium" : "low",
    });
  }

  if (spend > 0) {
    recommendations.push({
      type: "budget",
      recommendation: "Keep the next budget decision tied to observed conversion results and spend limits; do not scale purely from impressions or clicks.",
      evidence: [...evidence, `Observed spend: ${spend} cents`],
      confidence: conversions > 0 ? "medium" : "low",
    });
  }

  return recommendations;
}


/** Human-readable guardrail summary for the Command Center. */
export function summarizeRecommendationSafety(recommendations: StrategistRecommendation[]) {
  return {
    total: recommendations.length,
    highConfidence: recommendations.filter((item) => item.confidence === "high").length,
    mediumConfidence: recommendations.filter((item) => item.confidence === "medium").length,
    lowConfidence: recommendations.filter((item) => item.confidence === "low").length,
    requiresFreshData: recommendations.some((item) => item.type === "diagnostic" && item.confidence === "low"),
  };
}


export type RecommendationPriority = "critical" | "high" | "normal";

export function prioritizeStrategistRecommendations(
  recommendations: StrategistRecommendation[],
): Array<StrategistRecommendation & { priority: RecommendationPriority }> {
  return recommendations.map((item) => {
    const priority: RecommendationPriority =
      item.type === "diagnostic" && item.confidence === "low"
        ? "critical"
        : item.type === "budget"
          ? "high"
          : "normal";
    return { ...item, priority };
  });
}


export type StrategistActionability = {
  actionable: boolean;
  blockers: string[];
};

/** Prevents operational recommendations from being treated as ready when their evidence is insufficient. */
export function assessRecommendationActionability(
  recommendation: StrategistRecommendation,
): StrategistActionability {
  const blockers: string[] = [];
  if (recommendation.confidence === "low") blockers.push("low-confidence evidence");
  if (recommendation.evidence.some((item) => item.includes("No product context available"))) blockers.push("missing product context");
  if (recommendation.type === "budget" && !recommendation.evidence.some((item) => item.startsWith("Observed spend:"))) blockers.push("missing observed spend");
  return { actionable: blockers.length === 0, blockers };
}
