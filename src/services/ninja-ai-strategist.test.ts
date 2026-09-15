import { describe, expect, it } from "vitest";
import { runNinjaStrategist } from "./ninja-ai-strategist";

describe("NINJA AI Strategist foundation", () => {
  it("refuses to fabricate insight without usable observed data", () => {
    const result = runNinjaStrategist({ snapshots: [] });
    expect(result.status).toBe("insufficient_data");
    expect(result.insights).toEqual([]);
  });

  it("derives explainable risk from observed campaign metrics", () => {
    const result = runNinjaStrategist({ snapshots: [{ campaignId: "c1", channel: "meta", observedAt: "2026-09-15T10:00:00Z", spendCents: 1000, impressions: 10000, clicks: 20, conversions: 0, revenueCents: 0 }] });
    expect(result.status).toBe("ready");
    expect(result.insights.some((i) => i.kind === "risk" && i.message.includes("CTR"))).toBe(true);
    expect(result.insights.some((i) => i.kind === "risk" && i.message.includes("Nenhuma conversão"))).toBe(true);
  });

  it("keeps evidence tied to the observed input", () => {
    const result = runNinjaStrategist({ snapshots: [{ campaignId: "c1", channel: "google", observedAt: "2026-09-15T10:00:00Z", spendCents: 1000, impressions: 1000, clicks: 100, conversions: 5, revenueCents: 2500 }] });
    expect(result.status).toBe("ready");
    expect(result.insights.some((i) => i.kind === "opportunity" && i.evidence.includes("roas=2.50x"))).toBe(true);
  });
});
