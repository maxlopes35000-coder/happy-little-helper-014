import { describe, expect, it } from "vitest";
import {
  classifyInfrastructureHealth,
  createObservabilityEvent,
  isProductionReleaseEligible,
  normalizeDeploymentState,
  normalizeEnvironment,
  validateProductionConfiguration,
} from "./stage12-infrastructure";

describe("Stage 12 infrastructure policy", () => {
  const now = "2026-09-17T00:00:00.000Z";

  it("requires every production gate", () => {
    const checks = ["build", "typescript", "unit", "lint", "security", "e2e"].map((name) => ({ name, status: "pass" as const, observedAt: now }));
    expect(isProductionReleaseEligible(checks)).toBe(true);
    expect(isProductionReleaseEligible(checks.slice(0, -1))).toBe(false);
  });

  it("never treats blocked or failed checks as healthy release evidence", () => {
    const blocked = [{ name: "e2e", status: "blocked" as const, observedAt: now }];
    const failed = [{ name: "build", status: "fail" as const, observedAt: now }];
    expect(isProductionReleaseEligible(blocked)).toBe(false);
    expect(isProductionReleaseEligible(failed)).toBe(false);
    expect(classifyInfrastructureHealth(blocked)).toBe("degraded");
    expect(classifyInfrastructureHealth(failed)).toBe("down");
  });

  it("normalizes environment and deployment state safely", () => {
    expect(normalizeEnvironment(" PRODUCTION ")).toBe("production");
    expect(normalizeEnvironment("unknown")).toBe("development");
    expect(normalizeDeploymentState("released")).toBe("released");
    expect(normalizeDeploymentState("unknown-state")).toBe("pending");
    expect(classifyInfrastructureHealth([])).toBe("unknown");
  });

  it("fails closed for missing production configuration", () => {
    expect(validateProductionConfiguration("production", { A: "ok" }, ["A", "B"])).toEqual({ valid: false, missing: ["B"] });
    expect(validateProductionConfiguration("production", { A: "ok", B: "ok" }, ["A", "B"]).valid).toBe(true);
    expect(validateProductionConfiguration("testing", {}, ["A"]).valid).toBe(true);
  });

  it("creates auditable observability events with explicit outcome and timestamp", () => {
    expect(createObservabilityEvent({ event: "deploy", requestId: "req-1", environment: "staging", outcome: "success", observedAt: now })).toEqual({
      event: "deploy", requestId: "req-1", environment: "staging", outcome: "success", observedAt: now,
    });
  });
});
