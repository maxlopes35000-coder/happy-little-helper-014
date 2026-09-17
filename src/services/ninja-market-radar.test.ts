import { describe, expect, it } from "vitest";
import { scoreMarketSignal, summarizeRadarSignals } from "./ninja-market-radar";

describe("NINJA Market Radar", () => {
  it("refuses to fabricate a score when no signal exists", () => {
    const result = scoreMarketSignal({ id: "empty", market: "BR", countryCode: "BR", evidenceStatus: "observed" });
    expect(result.score).toBeNull();
    expect(result.reason).toContain("Dados insuficientes");
  });

  it("calculates an explainable score from supplied signals only", () => {
    const result = scoreMarketSignal({
      id: "br-health",
      market: "BR",
      countryCode: "BR",
      demand: 90,
      trend: 80,
      competition: 30,
      growth: 70,
      evidenceStatus: "observed",
      source: "controlled-test",
      confidence: 92,
    });
    expect(result.score).not.toBeNull();
    expect(result.score).toBeGreaterThan(0);
    expect(result.source).toBe("controlled-test");
    expect(result.confidence).toBe(92);
  });

  it("keeps evidence states separate", () => {
    const summary = summarizeRadarSignals([
      { id: "a", market: "BR", countryCode: "BR", demand: 80, evidenceStatus: "observed" },
      { id: "b", market: "US", countryCode: "US", demand: 70, evidenceStatus: "estimated" },
      { id: "c", market: "PT", countryCode: "PT", demand: 60, evidenceStatus: "demo" },
    ]);
    expect(summary.total).toBe(3);
    expect(summary.usable).toBe(3);
    expect(summary.byEvidence).toEqual({ observed: 1, estimated: 1, demo: 1 });
  });
});
