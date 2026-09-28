export type AdsControlAction = "pause" | "scale";
export type AdsControlDecision = {
  action: AdsControlAction | "none";
  reason: string;
  nextDailyBudgetCents?: number;
};

export type AdsControlInput = {
  spendTodayCents: number;
  maxDailySpendCents?: number | null;
  maxTotalSpendCents?: number | null;
  spendTotalCents?: number;
  autoPauseOnLimit: boolean;
  autoScaleEnabled: boolean;
  roas: number | null;
  scaleMinRoas?: number | null;
  currentDailyBudgetCents: number;
  minDailyBudgetCents: number;
  maxDailyBudgetCents?: number | null;
  scaleStepPercent: number;
};

export function decideAdsControl(input: AdsControlInput): AdsControlDecision {
  if (input.autoPauseOnLimit && input.maxTotalSpendCents != null && (input.spendTotalCents ?? input.spendTodayCents) >= input.maxTotalSpendCents) {\n    return { action: "pause", reason: "total_spend_limit_reached" };\n  }\n\n  if (input.autoPauseOnLimit && input.maxDailySpendCents != null && input.spendTodayCents >= input.maxDailySpendCents) {
    return { action: "pause", reason: "daily_spend_limit_reached" };
  }

  if (
    input.autoScaleEnabled &&
    input.roas != null &&
    input.scaleMinRoas != null &&
    input.roas >= input.scaleMinRoas &&
    input.currentDailyBudgetCents > 0 &&
    input.scaleStepPercent > 0
  ) {
    const proposed = Math.round(input.currentDailyBudgetCents * (1 + input.scaleStepPercent / 100));
    const bounded = Math.max(
      input.minDailyBudgetCents,
      input.maxDailyBudgetCents == null ? proposed : Math.min(proposed, input.maxDailyBudgetCents),
    );
    if (bounded > input.currentDailyBudgetCents) {
      return { action: "scale", reason: "roas_scale_threshold_reached", nextDailyBudgetCents: bounded };
    }
  }

  return { action: "none", reason: "no_guardrail_triggered" };
}

export function normalizedScaleBudget(input: Pick<AdsControlInput, "currentDailyBudgetCents" | "minDailyBudgetCents" | "maxDailyBudgetCents" | "scaleStepPercent">) {
  return decideAdsControl({
    spendTodayCents: 0,
    autoPauseOnLimit: false,
    autoScaleEnabled: true,
    roas: 1,
    scaleMinRoas: 0,
    ...input,
  }).nextDailyBudgetCents ?? input.currentDailyBudgetCents;
}
