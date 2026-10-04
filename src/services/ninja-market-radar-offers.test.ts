import { describe, expect, it } from "vitest";
import { calculateOfferTrend, filterRadarOffers } from "./ninja-market-radar-offers";

describe("market radar offer trends", () => {
  it("detects an upward public signal from temporal observations", () => {
    const result = calculateOfferTrend([
      { observedAt: "2026-09-01T00:00:00Z", demandValue: 100, adAgeDays: 3, evidenceStatus: "OBSERVADO", source: "Demand Finder" },
      { observedAt: "2026-09-08T00:00:00Z", demandValue: 130, adAgeDays: 8, evidenceStatus: "OBSERVADO", source: "Demand Finder" },
    ]);
    expect(result.trend).toBe("EM ALTA");
  });

  it("detects a downward public signal", () => {
    const result = calculateOfferTrend([
      { observedAt: "2026-09-01T00:00:00Z", demandValue: 100, adAgeDays: 8, evidenceStatus: "OBSERVADO", source: "Demand Finder" },
      { observedAt: "2026-09-08T00:00:00Z", demandValue: 70, adAgeDays: 2, evidenceStatus: "OBSERVADO", source: "Demand Finder" },
    ]);
    expect(result.trend).toBe("EM BAIXA");
  });

  it("never fabricates a temporal trend from a single observation", () => {
    expect(calculateOfferTrend([
      { observedAt: "2026-09-01T00:00:00Z", evidenceStatus: "OBSERVADO", source: "Meta Ad Library" },
    ])).toEqual({ trend: "ESTÁVEL", score: null, basis: "SEM_BASE_TEMPORAL" });
  });

  it("filters the radar without changing source data", () => {
    const offers = [
      { id: "1", offerKey: "a", offerName: "A", offerType: "infoproduto", source: "x", firstSeenAt: "2026-01-01", lastSeenAt: "2026-01-02", trend: "EM BAIXA", trendScore: -20, trendBasis: "DEMANDA", saturationIndex: null, saturationStatus: "AGUARDANDO_C4" },
      { id: "2", offerKey: "b", offerName: "B", offerType: "fisico", source: "x", firstSeenAt: "2026-01-01", lastSeenAt: "2026-01-02", trend: "EM ALTA", trendScore: 20, trendBasis: "DEMANDA", saturationIndex: null, saturationStatus: "AGUARDANDO_C4" },
    ] as const;
    expect(filterRadarOffers(offers, "EM BAIXA").map((o) => o.id)).toEqual(["1"]);
  });
});
