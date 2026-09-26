export type SpendGateDecision = "ALLOW" | "REQUIRES_APPROVAL" | "BLOCK";
export type SpendGateReason =
  | "approved"
  | "approval_required"
  | "daily_limit"
  | "campaign_limit"
  | "period_limit"
  | "missing_budget"
  | "provider_unavailable";

export type SpendGateInput = {
  amountCents: number;
  dailySpentCents: number;
  dailyLimitCents?: number | null;
  campaignSpentCents: number;
  campaignLimitCents?: number | null;
  periodSpentCents: number;
  periodLimitCents?: number | null;
  requiresApproval?: boolean;
  approved?: boolean;
  providerAvailable?: boolean;
};

export type SpendGateResult = {
  decision: SpendGateDecision;
  reason: SpendGateReason;
  remainingDailyCents: number | null;
  remainingCampaignCents: number | null;
  remainingPeriodCents: number | null;
};

/**
 * Financial safety boundary for consequential external spend.
 * It never increases a limit and never authorizes a missing/blocked provider.
 */
export function evaluateSpendGate(input: SpendGateInput): SpendGateResult {
  const amount = Math.max(0, Math.floor(input.amountCents));
  const dailyRemaining = input.dailyLimitCents == null
    ? null
    : Math.max(0, input.dailyLimitCents - Math.max(0, input.dailySpentCents));
  const campaignRemaining = input.campaignLimitCents == null
    ? null
    : Math.max(0, input.campaignLimitCents - Math.max(0, input.campaignSpentCents));
  const periodRemaining = input.periodLimitCents == null
    ? null
    : Math.max(0, input.periodLimitCents - Math.max(0, input.periodSpentCents));

  if (input.providerAvailable === false) {
    return { decision: "BLOCK", reason: "provider_unavailable", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }

  if (dailyRemaining !== null && amount > dailyRemaining) {
    return { decision: "BLOCK", reason: "daily_limit", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }
  if (campaignRemaining !== null && amount > campaignRemaining) {
    return { decision: "BLOCK", reason: "campaign_limit", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }
  if (periodRemaining !== null && amount > periodRemaining) {
    return { decision: "BLOCK", reason: "period_limit", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }
  if (amount === 0) {
    return { decision: "BLOCK", reason: "missing_budget", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }
  if (input.requiresApproval && !input.approved) {
    return { decision: "REQUIRES_APPROVAL", reason: "approval_required", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
  }

  return { decision: "ALLOW", reason: "approved", remainingDailyCents: dailyRemaining, remainingCampaignCents: campaignRemaining, remainingPeriodCents: periodRemaining };
}
