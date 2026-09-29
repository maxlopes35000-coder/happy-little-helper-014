import { DEFAULT_ADS_OPTIMIZATION_POLICY, type AdsOptimizationPolicy } from "../config/ads-platform";

export type AdsOptimizationSnapshot = {
  spendTodayCents: number;
  spendTotalCents: number;
  currentDailyBudgetCents: number;
  roas: number | null;
  scaleEventsToday: number;
};

export type AdsOptimizationDecision =
  | { action: "pause"; reason: "daily_limit" | "total_limit" }
  | { action: "scale"; reason: "roas_threshold"; nextDailyBudgetCents: number }
  | { action: "none"; reason: "no_trigger" | "scale_cap_reached" };

export function decideAdsOptimization(
  snapshot: AdsOptimizationSnapshot,
  policy: AdsOptimizationPolicy = DEFAULT_ADS_OPTIMIZATION_POLICY,
): AdsOptimizationDecision {
  if (policy.autoPauseOnTotalLimit && policy.maxTotalSpendCents != null && snapshot.spendTotalCents >= policy.maxTotalSpendCents) {
    return { action: "pause", reason: "total_limit" };
  }

  if (policy.autoPauseOnDailyLimit && policy.maxDailyBudgetCents != null && snapshot.spendTodayCents >= policy.maxDailyBudgetCents) {
    return { action: "pause", reason: "daily_limit" };
  }

  if (!policy.autoScaleEnabled || policy.scaleMinRoas == null || snapshot.roas == null) {
    return { action: "none", reason: "no_trigger" };
  }

  if (snapshot.scaleEventsToday >= policy.maxScaleEventsPerDay) {
    return { action: "none", reason: "scale_cap_reached" };
  }

  if (snapshot.roas < policy.scaleMinRoas) {
    return { action: "none", reason: "no_trigger" };
  }

  const proposed = Math.round(snapshot.currentDailyBudgetCents * (1 + policy.scaleStepPercent / 100));
  const bounded = Math.max(
    policy.minDailyBudgetCents,
    policy.maxDailyBudgetCents == null ? proposed : Math.min(proposed, policy.maxDailyBudgetCents),
  );

  if (bounded <= snapshot.currentDailyBudgetCents) return { action: "none", reason: "no_trigger" };
  return { action: "scale", reason: "roas_threshold", nextDailyBudgetCents: bounded };
}
