import { describe, expect, it } from "vitest";
import { calculateNinjaScore } from "./ninja-score";

describe("calculateNinjaScore", () => {
  it("refuses to invent a score without observed data", () => {
    const result = calculateNinjaScore({ revenueCents: 0, spendCents: 0, profitCents: 0, conversions: 0, impressions: 0, clicks: 0, hasData: false });
    expect(result.status).toBe("insufficient_data");
    expect(result.score).toBeNull();
    expect(result.factors).toHaveLength(0);
  });

  it("returns a bounded explainable score from observed metrics", () => {
    const result = calculateNinjaScore({ revenueCents: 100000, spendCents: 25000, profitCents: 60000, conversions: 20, impressions: 10000, clicks: 500, hasData: true });
    expect(result.status).toBe("ready");
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.factors).toHaveLength(5);
    expect(result.factors.every((factor) => factor.evidence.length > 0)).toBe(true);
    expect(result.explanation).toContain("métricas observadas");
  });

  it("keeps zero-denominator metrics explainable", () => {
    const result = calculateNinjaScore({ revenueCents: 10000, spendCents: 0, profitCents: 2000, conversions: 0, impressions: 0, clicks: 0, hasData: true });
    expect(result.status).toBe("ready");
    expect(result.factors.find((factor) => factor.id === "roas")?.evidence).toBe("spendCents=0");
    expect(result.factors.find((factor) => factor.id === "traffic")?.evidence).toBe("impressions=0");
    expect(result.factors.find((factor) => factor.id === "conversion")?.evidence).toBe("clicks=0");
  });
});
