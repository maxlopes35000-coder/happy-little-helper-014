import { describe, expect, it } from "vitest";
import { evaluateSpendGate } from "./ninja-spend-gate";

describe("ninja spend gate", () => {
  const base = { amountCents: 1000, dailySpentCents: 0, campaignSpentCents: 0, periodSpentCents: 0 };

  it("blocks when a daily limit would be exceeded", () => {
    expect(evaluateSpendGate({ ...base, dailySpentCents: 950, dailyLimitCents: 1000 }).decision).toBe("BLOCK");
  });

  it("requires approval before consequential spend", () => {
    expect(evaluateSpendGate({ ...base, requiresApproval: true }).decision).toBe("REQUIRES_APPROVAL");
  });

  it("allows approved spend inside every configured limit", () => {
    expect(evaluateSpendGate({ ...base, dailyLimitCents: 2000, campaignLimitCents: 5000, periodLimitCents: 10000, requiresApproval: true, approved: true }).decision).toBe("ALLOW");
  });

  it("blocks when the provider is unavailable", () => {
    expect(evaluateSpendGate({ ...base, providerAvailable: false }).reason).toBe("provider_unavailable");
  });
});
