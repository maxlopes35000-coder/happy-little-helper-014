export const ADS_CHANNELS = ["meta", "google", "tiktok"] as const;
export type AdsChannel = (typeof ADS_CHANNELS)[number];

export type AdsObjective = "sales" | "leads" | "traffic" | "awareness";

export type AdsOptimizationPolicy = {
  autoPauseOnDailyLimit: boolean;
  autoPauseOnTotalLimit: boolean;
  autoScaleEnabled: boolean;
  scaleMinRoas: number | null;
  scaleStepPercent: number;
  minDailyBudgetCents: number;
  maxDailyBudgetCents: number | null;
  maxTotalSpendCents: number | null;
  maxScaleEventsPerDay: number;
};

export const DEFAULT_ADS_OPTIMIZATION_POLICY: AdsOptimizationPolicy = {
  autoPauseOnDailyLimit: true,
  autoPauseOnTotalLimit: true,
  autoScaleEnabled: false,
  scaleMinRoas: null,
  scaleStepPercent: 20,
  minDailyBudgetCents: 1000,
  maxDailyBudgetCents: null,
  maxTotalSpendCents: null,
  maxScaleEventsPerDay: 1,
};

export const ADS_CHANNEL_CAPABILITIES: Record<AdsChannel, {
  name: string;
  supportsCampaignCreate: boolean;
  supportsCampaignPause: boolean;
  supportsBudgetMutation: boolean;
  supportsMetricSync: boolean;
}> = {
  meta: { name: "Meta Ads", supportsCampaignCreate: true, supportsCampaignPause: true, supportsBudgetMutation: true, supportsMetricSync: true },
  google: { name: "Google Ads", supportsCampaignCreate: true, supportsCampaignPause: true, supportsBudgetMutation: true, supportsMetricSync: true },
  tiktok: { name: "TikTok Ads", supportsCampaignCreate: true, supportsCampaignPause: true, supportsBudgetMutation: true, supportsMetricSync: true },
};

export function isAdsChannel(value: string): value is AdsChannel {
  return (ADS_CHANNELS as readonly string[]).includes(value);
}

export function validateAdsOptimizationPolicy(policy: AdsOptimizationPolicy): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(policy.minDailyBudgetCents) || policy.minDailyBudgetCents < 1) errors.push("min_daily_budget_invalid");
  if (policy.maxDailyBudgetCents != null && policy.maxDailyBudgetCents < policy.minDailyBudgetCents) errors.push("max_daily_budget_below_minimum");
  if (policy.maxTotalSpendCents != null && policy.maxTotalSpendCents < 1) errors.push("max_total_spend_invalid");
  if (policy.scaleMinRoas != null && (!Number.isFinite(policy.scaleMinRoas) || policy.scaleMinRoas <= 0)) errors.push("scale_roas_invalid");
  if (policy.scaleStepPercent <= 0 || policy.scaleStepPercent > 100) errors.push("scale_step_invalid");
  if (!Number.isInteger(policy.maxScaleEventsPerDay) || policy.maxScaleEventsPerDay < 0) errors.push("max_scale_events_invalid");
  return errors;
}
