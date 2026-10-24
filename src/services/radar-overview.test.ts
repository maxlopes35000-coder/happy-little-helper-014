import { describe, expect, it } from "vitest";
import { buildRadarOverview, heatBand, type RadarOfferInput } from "./radar-overview";

const geo = [
  { countryCode: "PT", intensity: 40, offers: 1, sources: ["meta_ad_library"], updatedAt: "2026-10-24T10:00:00Z" },
  { countryCode: "BR", intensity: 82, offers: 2, sources: ["meta_ad_library"], updatedAt: "2026-10-24T11:00:00Z" },
  { countryCode: "US", intensity: 10, offers: 1, sources: ["meta_ad_library"], updatedAt: "2026-10-24T09:00:00Z" },
];

const bf = { event: "Black Friday", country: "BR", date: "2026-11-27", daysUntil: 34, matchType: "evento comercial amplo" as const };

const offers: RadarOfferInput[] = [
  { id: "a", offerName: "Curso A", countryCode: "BR", score: { value: 71, trend: "alta", seasonal: [bf], calculatedAt: "2026-10-24T11:00:00Z" } },
  { id: "b", offerName: "Curso B", countryCode: "BR", score: { value: 55, trend: "baixa", seasonal: [bf], calculatedAt: "2026-10-24T12:00:00Z" } },
  { id: "c", offerName: "Curso C", countryCode: null, score: null },
];

describe("radar overview", () => {
  it("bands the 0-100 index at 75 / 50 / 25", () => {
    expect(heatBand(75)).toBe("muito_quente");
    expect(heatBand(74.9)).toBe("quente");
    expect(heatBand(50)).toBe("quente");
    expect(heatBand(25)).toBe("morno");
    expect(heatBand(24)).toBe("frio");
  });

  it("ranks countries by intensity without changing values", () => {
    const o = buildRadarOverview(geo, offers);
    expect(o.countries.map((c) => c.countryCode)).toEqual(["BR", "PT", "US"]);
    expect(o.countries[0]!.intensity).toBe(82);
    expect(o.bandCounts).toEqual({ muito_quente: 1, quente: 0, morno: 1, frio: 1 });
  });

  it("counts offers without a score as sem_nota, never as a trend", () => {
    const o = buildRadarOverview(geo, offers);
    expect(o.trendCounts).toEqual({ alta: 1, estavel: 0, baixa: 1, sem_nota: 1 });
    expect(o.offersInRadar).toBe(3);
    expect(o.offersScored).toBe(2);
  });

  it("merges the same seasonal event across offers and keeps the latest calculation time", () => {
    const o = buildRadarOverview(geo, offers);
    expect(o.upcomingSeasonal).toHaveLength(1);
    expect(o.upcomingSeasonal[0]!.offers).toBe(2);
    expect(o.lastCalculatedAt).toBe("2026-10-24T12:00:00Z");
    expect(o.topOffers.map((t) => t.id)).toEqual(["a", "b"]);
  });

  it("returns an empty overview with no data instead of inventing values", () => {
    const o = buildRadarOverview([], []);
    expect(o.countriesWithIndex).toBe(0);
    expect(o.lastCalculatedAt).toBeNull();
    expect(o.topOffers).toEqual([]);
  });
});
