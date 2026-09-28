import { describe, expect, it } from "vitest";
import { decideAdsControl } from "./ads-control-engine";

describe("ads control engine", () => {
  it("pauses at the configured daily spend ceiling", () => {
    const result = decideAdsControl({
      spendTodayCents: 10000,
      maxDailySpendCents: 10000,
      autoPauseOnLimit: true,
      autoScaleEnabled: false,
      roas: null,
      currentDailyBudgetCents: 5000,
      minDailyBudgetCents: 100,
      maxDailyBudgetCents: 20000,
      scaleStepPercent: 20,
    });
    expect(result).toEqual({ action: "pause", reason: "daily_spend_limit_reached" });
  });

  it("scales only when observed ROAS reaches the configured threshold", () => {
    const result = decideAdsControl({
      spendTodayCents: 5000,
      maxDailySpendCents: 50000,
      autoPauseOnLimit: true,
      autoScaleEnabled: true,
      roas: 3,
      scaleMinRoas: 2,
      currentDailyBudgetCents: 10000,
      minDailyBudgetCents: 100,
      maxDailyBudgetCents: 12000,
      scaleStepPercent: 20,
    });
    expect(result.action).toBe("scale");
    expect(result.nextDailyBudgetCents).toBe(12000);
  });

  it("does not fabricate a scale decision when ROAS is unavailable", () => {
    const result = decideAdsControl({
      spendTodayCents: 1000,
      maxDailySpendCents: 50000,
      autoPauseOnLimit: true,
      autoScaleEnabled: true,
      roas: null,
      scaleMinRoas: 2,
      currentDailyBudgetCents: 10000,
      minDailyBudgetCents: 100,
      maxDailyBudgetCents: 20000,
      scaleStepPercent: 20,
    });
    expect(result.action).toBe("none");
  });
});
