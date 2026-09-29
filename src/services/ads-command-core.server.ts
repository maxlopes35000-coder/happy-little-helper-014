import { ADS_CHANNELS, type AdsChannel, type AdsObjective, validateAdsOptimizationPolicy, type AdsOptimizationPolicy } from "@/config/ads-platform";

const OBJECTIVES: readonly AdsObjective[] = ["sales", "leads", "traffic", "awareness"];

export type CampaignCommandInput = {
  projectId: string;
  name: string;
  channel: AdsChannel;
  dailyBudgetCents: number;
  objective?: string | null;
};

export function normalizeAdsObjective(value?: string | null): AdsObjective {
  const normalized = String(value ?? "sales").trim().toLowerCase();
  if (normalized === "sale" || normalized === "ecommerce" || normalized === "conversions") return "sales";
  if (normalized === "lead" || normalized === "lead_generation") return "leads";
  if (normalized === "traffic" || normalized === "clicks") return "traffic";
  if (normalized === "awareness" || normalized === "reach") return "awareness";
  return OBJECTIVES.includes(normalized as AdsObjective) ? normalized as AdsObjective : "sales";
}

export function validateCampaignCommand(input: CampaignCommandInput): string[] {
  const errors: string[] = [];
  if (!input.projectId.trim()) errors.push("project_required");
  if (!input.name.trim() || input.name.trim().length > 255) errors.push("campaign_name_invalid");
  if (!ADS_CHANNELS.includes(input.channel)) errors.push("campaign_channel_invalid");
  if (!Number.isInteger(input.dailyBudgetCents) || input.dailyBudgetCents < 100) errors.push("daily_budget_invalid");
  return errors;
}

export function normalizeOptimizationPolicy(input: Partial<AdsOptimizationPolicy>): AdsOptimizationPolicy {
  const policy: AdsOptimizationPolicy = {
    autoPauseOnDailyLimit: input.autoPauseOnDailyLimit ?? true,
    autoPauseOnTotalLimit: input.autoPauseOnTotalLimit ?? true,
    autoScaleEnabled: input.autoScaleEnabled ?? false,
    scaleMinRoas: input.scaleMinRoas ?? null,
    scaleStepPercent: input.scaleStepPercent ?? 20,
    minDailyBudgetCents: input.minDailyBudgetCents ?? 1000,
    maxDailyBudgetCents: input.maxDailyBudgetCents ?? null,
    maxTotalSpendCents: input.maxTotalSpendCents ?? null,
    maxScaleEventsPerDay: input.maxScaleEventsPerDay ?? 1,
  };
  const errors = validateAdsOptimizationPolicy(policy);
  if (errors.length) throw new Error(errors[0]);
  return policy;
}

export function channelFromStoredValue(value: unknown): AdsChannel {
  const normalized = String(value ?? "").toLowerCase().replace(/\s+ads$/, "");
  if (!ADS_CHANNELS.includes(normalized as AdsChannel)) throw new Error("campaign_channel_invalid");
  return normalized as AdsChannel;
}

export function assertSafeExternalCreate(input: CampaignCommandInput) {
  const errors = validateCampaignCommand(input);
  if (errors.length) throw new Error(errors[0]);
  return {
    ...input,
    name: input.name.trim(),
    objective: normalizeAdsObjective(input.objective),
    status: "paused" as const,
  };
}
