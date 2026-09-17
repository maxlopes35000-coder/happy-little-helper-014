import { describe, expect, it } from "vitest";
import { getMarketFreshness, scoreMarketSignal, summarizeRadarSignals } from "./ninja-market-radar";
import { buildProductAngles, rankMarketOpportunities } from "./ninja-market-opportunity";

describe("NINJA Market Radar", () => {
  it("refuses to fabricate a score when no signal exists", () => {
    const result = scoreMarketSignal({ id: "empty", market: "BR", countryCode: "BR", evidenceStatus: "observed" });
    expect(result.score).toBeNull();
    expect(result.reason).toContain("Dados insuficientes");
  });
  it("calculates an explainable score from supplied signals only", () => {
    const result = scoreMarketSignal({ id: "br-health", market: "BR", countryCode: "BR", demand: 90, trend: 80, competition: 30, growth: 70, evidenceStatus: "observed", source: "controlled-test", confidence: 92 });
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
  it("ranks opportunity signals without creating new inputs", () => {
    const ranked = rankMarketOpportunities([
      { id: "low", countryCode: "BR", region: "BR", heat: "low", demandSignal: "observed", productAngles: [], formats: [], evidenceStatus: "observed" },
      { id: "high", countryCode: "US", region: "US", heat: "high", demandSignal: "observed", productAngles: [], formats: [], evidenceStatus: "observed" },
    ]);
    expect(ranked.map((item) => item.id)).toEqual(["high", "low"]);
  });
  it("never promotes demo signals into the operational opportunity ranking", () => {
    const ranked = rankMarketOpportunities([
      { id: "demo-hot", countryCode: "XX", region: "Demo", heat: "very_high", demandSignal: "sample", productAngles: ["sample"], formats: ["sample"], evidenceStatus: "demo" },
      { id: "estimated", countryCode: "US", region: "North America", heat: "high", demandSignal: "public source", productAngles: [], formats: [], evidenceStatus: "estimated", source: "public" },
    ]);
    expect(ranked.map((item) => item.id)).toEqual(["estimated"]);
  });
  it("expands only supplied product angles and formats", () => {
    expect(buildProductAngles({ productAngles: ["course", "template"], formats: ["digital", "bundle"] })).toHaveLength(4);
  });
  it("marks a source stale after its declared refresh window", () => {
    expect(getMarketFreshness({ updatedAt: "2026-01-01T00:00:00Z", nextRefreshAt: "2026-01-02T00:00:00Z" })).toBe("stale");
  });
  it("rejects malformed freshness timestamps instead of calling them live", () => {
    expect(getMarketFreshness({ updatedAt: "not-a-date" })).toBe("error");
    expect(getMarketFreshness({ updatedAt: new Date().toISOString(), nextRefreshAt: "not-a-date" })).toBe("error");
  });
  it("preserves explicit sync errors and never hides them as live", () => {
    expect(getMarketFreshness({ updatedAt: new Date().toISOString(), syncStatus: "error" })).toBe("error");
    expect(getMarketFreshness({ updatedAt: new Date().toISOString(), syncStatus: "not_connected" })).toBe("not_connected");
    expect(getMarketFreshness({ updatedAt: new Date().toISOString(), syncStatus: "syncing" })).toBe("syncing");
  });
});
