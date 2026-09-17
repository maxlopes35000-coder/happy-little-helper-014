import { describe, expect, it } from "vitest";
import { isProductionGateComplete, productionDecision, summarizeProductionGates } from "./stage13-production-gates";

describe("Stage 13 production gates", () => {
  const observedAt = "2026-09-17T21:00:00.000Z";
  const complete = ["build", "typescript", "unit", "lint", "security", "e2e"].map((name) => ({
    name: name as "build" | "typescript" | "unit" | "lint" | "security" | "e2e",
    status: "pass" as const,
    observedAt,
  }));

  it("requires every production gate", () => {
    expect(isProductionGateComplete(complete)).toBe(true);
    expect(isProductionGateComplete(complete.slice(0, -1))).toBe(false);
  });

  it("distinguishes failure, dependency block and missing evidence", () => {
    expect(productionDecision([{ name: "e2e", status: "fail", observedAt }])).toBe("blocked_by_failure");
    expect(productionDecision([{ name: "e2e", status: "blocked", observedAt }])).toBe("blocked_by_dependency");
    expect(productionDecision([])).toBe("incomplete_evidence");
  });

  it("reports an eligible release only from explicit passing evidence", () => {
    const summary = summarizeProductionGates(complete);
    expect(summary).toEqual({
      passed: ["build", "typescript", "unit", "lint", "security", "e2e"],
      failed: [],
      blocked: [],
      eligible: true,
    });
    expect(productionDecision(complete)).toBe("ready_for_release");
  });
});
