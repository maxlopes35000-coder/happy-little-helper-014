import { describe, expect, it } from "vitest";
import {
  finalAuditDecision,
  isFinalAuditComplete,
  summarizeFinalAudit,
} from "./stage14-final-audit";

describe("Stage 14 final audit", () => {
  const observedAt = "2026-09-17T22:00:00.000Z";
  const areas = [
    "tracking", "attribution", "commerce-checkout", "ninja-pay", "ninja-ai",
    "market-radar-globe", "ads", "crm-funnels-automations", "creator-studio",
    "ninja-api", "security", "infrastructure", "e2e-production-gates",
    "ninja-seo-auto", "ninja-demand-finder", "ninja-media-amplifier",
  ] as const;

  it("requires explicit pass evidence for every audited area", () => {
    const results = areas.map((area) => ({ area, status: "pass" as const, observedAt }));
    expect(isFinalAuditComplete(results)).toBe(true);
    expect(isFinalAuditComplete(results.slice(0, -1))).toBe(false);
  });

  it("keeps failures and dependency blocks visible", () => {
    const summary = summarizeFinalAudit([
      { area: "tracking", status: "pass", observedAt },
      { area: "ninja-pay", status: "blocked", observedAt, detail: "external provider unavailable" },
      { area: "security", status: "fail", observedAt, detail: "regression" },
    ]);
    expect(summary.passed).toEqual(["tracking"]);
    expect(summary.blocked).toEqual(["ninja-pay"]);
    expect(summary.failed).toEqual(["security"]);
    expect(summary.missing).toContain("attribution");
    expect(summary.complete).toBe(false);
    expect(finalAuditDecision([
      { area: "tracking", status: "pass", observedAt },
      { area: "security", status: "fail", observedAt },
    ])).toBe("blocked_by_failure");
  });
});
