import { describe, expect, it } from "vitest";
import { buildProductAngles, rankMarketOpportunities } from "./ninja-market-opportunity";

describe("market opportunity ranking", () => {
  it("ranks only supplied evidence and builds format angles", () => {
    const ranked = rankMarketOpportunities([
      { id: "a", countryCode: "BR", region: "SP", heat: "medium", demandSignal: "observed", productAngles: ["angle"], formats: ["PDF", "course"], evidenceStatus: "observed" },
      { id: "b", countryCode: "US", region: "CA", heat: "very_high", demandSignal: "observed", productAngles: ["b"], formats: ["PDF"], evidenceStatus: "observed" },
    ]);
    expect(ranked[0].id).toBe("b");
    expect(buildProductAngles(ranked[1])).toEqual([{ angle: "angle", format: "PDF" }, { angle: "angle", format: "course" }]);
  });
});
