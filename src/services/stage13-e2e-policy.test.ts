import { describe, expect, it } from "vitest";
import { hasCompleteE2EEvidence, summarizeE2E } from "./stage13-e2e-policy";

describe("Stage 13 E2E evidence policy", () => {
  const observedAt = "2026-09-17T21:30:00.000Z";
  const flows = [
    "authentication", "tenant-isolation", "tracking", "attribution-commerce",
    "checkout-payment", "api-v1-security", "creator-persistence", "error-observability",
  ] as const;

  it("requires explicit pass evidence for every critical flow", () => {
    const results = flows.map((flow) => ({ flow, status: "pass" as const, observedAt }));
    expect(hasCompleteE2EEvidence(results)).toBe(true);
    expect(hasCompleteE2EEvidence(results.slice(0, -1))).toBe(false);
  });

  it("keeps blocked and failed flows out of the completed set", () => {
    const summary = summarizeE2E([
      { flow: "authentication", status: "pass", observedAt },
      { flow: "checkout-payment", status: "blocked", observedAt, detail: "provider unavailable" },
      { flow: "tracking", status: "fail", observedAt, detail: "regression" },
    ]);
    expect(summary.passed).toEqual(["authentication"]);
    expect(summary.blocked).toEqual(["checkout-payment"]);
    expect(summary.failed).toEqual(["tracking"]);
    expect(summary.complete).toBe(false);
  });
});
