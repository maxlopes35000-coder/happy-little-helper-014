import { describe, expect, it } from "vitest";
import { hasReliableRoas, normalizeAdMetrics } from "./ads-metrics-normalizer";

describe("unified ads metrics", () => {
  it("calculates CPC, CPA and CTR from observed spend data", () => {
    const metrics = normalizeAdMetrics({ spend: 100, impressions: 10000, clicks: 200, conversions: 10 });
    expect(metrics.cpc).toBe(0.5);
    expect(metrics.cpa).toBe(10);
    expect(metrics.ctr).toBe(0.02);
    expect(metrics.roas).toBeNull();
    expect(hasReliableRoas(metrics)).toBe(false);
  });

  it("calculates ROAS only when observed revenue exists", () => {
    const metrics = normalizeAdMetrics({ spend: 100, impressions: 1000, clicks: 50, conversions: 5, revenue: 350 });
    expect(metrics.roas).toBe(3.5);
    expect(hasReliableRoas(metrics)).toBe(true);
  });

  it("fails closed on invalid numeric inputs", () => {
    const metrics = normalizeAdMetrics({ spend: Number.NaN, clicks: -1, conversions: Number.POSITIVE_INFINITY });
    expect(metrics.spend).toBe(0);
    expect(metrics.clicks).toBe(0);
    expect(metrics.conversions).toBe(0);
    expect(metrics.cpc).toBeNull();
  });
});
