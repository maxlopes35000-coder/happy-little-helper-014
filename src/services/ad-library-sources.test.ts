import { describe, expect, it } from "vitest";
import { evaluateValidated, librarySources } from "./ad-library-sources";

describe("librarySources", () => {
  it("API stays waiting until a real check says connected", () => {
    expect(librarySources({}).find((s) => s.id === "api_meta")?.state).toBe("aguardando");
    expect(librarySources({ metaLibraryConnected: true }).find((s) => s.id === "api_meta")?.state).toBe("conectada");
  });
  it("an error wins over connected", () => {
    expect(librarySources({ metaLibraryConnected: true, metaLibraryError: "x" })[0]?.state).toBe("erro");
  });
  it("API never claims Brazilian commercial ads", () => {
    expect(librarySources({})[0]?.doesNotCover).toMatch(/Brasil/);
  });
});

describe("evaluateValidated", () => {
  it("30 days + 3 variations + repeat = validated", () => {
    expect(evaluateValidated({ daysLive: 30, activeVariations: 3, repeatedElsewhere: true }).validated).toBe(true);
  });
  it("29 days is not validated", () => {
    expect(evaluateValidated({ daysLive: 29, activeVariations: 5, repeatedElsewhere: true }).validated).toBe(false);
  });
  it("unknown facts are never validated", () => {
    const r = evaluateValidated({ daysLive: 90, activeVariations: null, repeatedElsewhere: true });
    expect(r.validated).toBe(false);
    expect(r.conditions[1]?.met).toBeNull();
  });
});

import { daysLiveSince, estimateDailySpendRange } from "./ad-library-sources";
describe("estimateDailySpendRange", () => {
  it("needs reach, days and CPM", () => {
    expect(estimateDailySpendRange({ reach: 100000, daysLive: 10, cpmCents: null })).toBeNull();
    expect(estimateDailySpendRange({ reach: null, daysLive: 10, cpmCents: 2000 })).toBeNull();
  });
  it("reach 100000 over 10 days at CPM R$20 = R$200/day, range R$100 to R$400", () => {
    expect(estimateDailySpendRange({ reach: 100000, daysLive: 10, cpmCents: 2000 })).toEqual({ midCents: 20000, lowCents: 10000, highCents: 40000 });
  });
});
describe("daysLiveSince", () => {
  it("counts whole days and rejects unknown dates", () => {
    expect(daysLiveSince("2026-01-01T00:00:00Z", new Date("2026-01-31T12:00:00Z"))).toBe(30);
    expect(daysLiveSince(null)).toBeNull();
  });
});
