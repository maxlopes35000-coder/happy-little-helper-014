import { describe, expect, it } from "vitest";
import { assertSafeExternalCreate, channelFromStoredValue, normalizeAdsObjective, normalizeOptimizationPolicy, validateCampaignCommand } from "./ads-command-core.server";

describe("ads command core", () => {
  it("normalizes objectives without trusting provider-specific UI strings", () => {
    expect(normalizeAdsObjective("conversions")).toBe("sales");
    expect(normalizeAdsObjective("lead_generation")).toBe("leads");
    expect(normalizeAdsObjective("reach")).toBe("awareness");
  });

  it("rejects unsafe campaign commands before external mutation", () => {
    expect(validateCampaignCommand({ projectId: "", name: "", channel: "meta", dailyBudgetCents: 1 })).toContain("project_required");
    expect(validateCampaignCommand({ projectId: "p", name: "x", channel: "meta", dailyBudgetCents: 99 })).toContain("daily_budget_invalid");
  });

  it("keeps external creation explicitly paused", () => {
    expect(assertSafeExternalCreate({ projectId: "p", name: " Test ", channel: "google", dailyBudgetCents: 1000 }).status).toBe("paused");
  });

  it("normalizes and validates optimization policies", () => {
    const policy = normalizeOptimizationPolicy({ scaleMinRoas: 2, scaleStepPercent: 15 });
    expect(policy.autoScaleEnabled).toBe(false);
    expect(policy.scaleStepPercent).toBe(15);
    expect(() => normalizeOptimizationPolicy({ scaleStepPercent: 101 })).toThrow("scale_step_invalid");
  });

  it("accepts only supported stored channels", () => {
    expect(channelFromStoredValue("Google Ads")).toBe("google");
    expect(() => channelFromStoredValue("facebook")).toThrow("campaign_channel_invalid");
  });
});
