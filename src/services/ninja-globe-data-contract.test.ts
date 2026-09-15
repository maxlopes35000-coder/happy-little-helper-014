import { describe, expect, it } from "vitest";
import { aggregateRegionSignals, classifyHeat, normalizeHeatScore } from "./ninja-globe-data-contract";

describe("globe data contract", () => {
  it("normalizes and classifies heat", () => {
    expect(normalizeHeatScore(130)).toBe(100);
    expect(classifyHeat(85)).toBe("very_high");
    expect(classifyHeat(65)).toBe("high");
    expect(classifyHeat(40)).toBe("medium");
    expect(classifyHeat(10)).toBe("low");
  });

  it("aggregates region totals without exposing individual rows", () => {
    const result = aggregateRegionSignals([
      { countryCode: "BR", regionCode: "MT", regionName: "Mato Grosso", latitude: -12, longitude: -55, salesCount: 2, revenueCents: 1000, heatScore: 50, evidenceStatus: "observed", observedAt: "2026-09-01T00:00:00Z" },
      { countryCode: "BR", regionCode: "MT", regionName: "Mato Grosso", latitude: -12, longitude: -55, salesCount: 3, revenueCents: 2000, heatScore: 70, evidenceStatus: "observed", observedAt: "2026-09-02T00:00:00Z" },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].salesCount).toBe(5);
    expect(result[0].revenueCents).toBe(3000);
    expect(result[0].heatScore).toBe(70);
  });
});
