import { describe, expect, it } from "vitest";
import { decideAdsOptimization } from "./ads-optimization-engine";

describe("ads optimization engine", () => {
  it("pauses at a daily spend ceiling before scaling", () => {
    expect(decideAdsOptimization(
      { spendTodayCents: 10000, spendTotalCents: 10000, currentDailyBudgetCents: 5000, roas: 5, scaleEventsToday: 0 },
      { autoPauseOnDailyLimit: true, autoPauseOnTotalLimit: true, autoScaleEnabled: true, scaleMinRoas: 2, scaleStepPercent: 20, minDailyBudgetCents: 1000, maxDailyBudgetCents: 10000, maxTotalSpendCents: 50000, maxScaleEventsPerDay: 1 },
     )).toEqual({ action: "pause", reason: "daily_limit" });
  });

  it("pauses when the total ceiling is reached", () => {
    expect(decideAdsOptimization(
      { spendTodayCents: 500, spendTotalCents: 50000, currentDailyBudgetCents: 5000, roas: 4, scaleEventsToday: 0 },
      { autoPauseOnDailyLimit: true, autoPauseOnTotalLimit: true, autoScaleEnabled: true, scaleMinRoas: 2, scaleStepPercent: 20, minDailyBudgetCents: 1000, maxDailyBudgetCents: 20000, maxTotalSpendCents: 50000, maxScaleEventsPerDay: 1 },
    )).toEqual({ action: "pause", reason: "total_limit" });
  });

  it("scales only after the ROAS threshold and hard cap checks", () => {
    expect(decideAdsOptimization(
      { spendTodayCents: 500, spendTotalCents: 5000, currentDailyBudgetCents: 5000, roas: 3, scaleEventsToday: 0 },
      { autoPauseOnDailyLimit: true, autoPauseOnTotalLimit: true, autoScaleEnabled: true, scaleMinRoas: 2.5, scaleStepPercent: 20, minDailyBudgetCents: 1000, maxDailyBudgetCents: 5500, maxTotalSpendCents: 50000, maxScaleEventsPerDay: 1 },
    )).toEqual({ action: "scale", reason: "roas_threshold", nextDailyBudgetCents: 5500 });
  });

  it("prevents repeated scaling in the same day", () => {
    expect(decideAdsOptimization(
      { spendTodayCents: 500, spendTotalCents: 5000, currentDailyBudgetCents: 5000, roas: 3, scaleEventsToday: 1 },
      { autoPauseOnDailyLimit: true, autoPauseOnTotalLimit: true, autoScaleEnabled: true, scaleMinRoas: 2.5, scaleStepPercent: 20, minDailyBudgetCents: 1000, maxDailyBudgetCents: 10000, maxTotalSpendCents: 50000, maxScaleEventsPerDay: 1 },
    )).toEqual({ action: "none", reason: "scale_cap_reached" });
  });
});
