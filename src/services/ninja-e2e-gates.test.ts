import { describe, expect, it } from "vitest";
import { productionReleaseReady, summarizeReleaseGates } from "./ninja-e2e-gates";

describe("production release gates", () => {
  it("requires every gate to pass", () => {
    expect(productionReleaseReady([{ name: "build", status: "pass", reason: "ok" }])).toBe(true);
    expect(productionReleaseReady([{ name: "e2e", status: "blocked", reason: "not run" }])).toBe(false);
  });

  it("summarizes gate states", () => {
    expect(summarizeReleaseGates([
      { name: "build", status: "pass", reason: "ok" },
      { name: "e2e", status: "fail", reason: "broken" },
      { name: "payments", status: "blocked", reason: "sandbox missing" },
    ])).toEqual({ total: 3, passed: 1, failed: 1, blocked: 1, ready: false });
  });
});
