import { describe, expect, it } from "vitest";
import { computeOfferIntelligence } from "./engine-core";
import { aggregateGeoDemand, buildGeoDemandIndex } from "./geo-demand-index";
import { collectSignals, mapSourceName, sourceReadiness, type EngineOffer } from "./market-signal-collector";
import { calcularOpportunityScore, describeCoverage, resolveWeights } from "./opportunity-scorer";
import { matchSeasonality, resolveEventDate } from "./seasonality-matcher";
import { normalizeAdCompetition, normalizeSearchVolume, normalizeTrendChange } from "./signal-normalizer";
import type { SinalMercado } from "./types";

const at = "2026-10-20T00:00:00Z";
const sig = (criterio: SinalMercado["criterio"], valorNormalizado: number, fonte: SinalMercado["fonte"] = "meta_ad_library", coletadoEm = at): SinalMercado => ({ fonte, criterio, valorNormalizado, coletadoEm });

describe("OpportunityScorer", () => {
  it("returns null instead of inventing a score when there is no signal", () => {
    const r = calcularOpportunityScore([]);
    expect(r.opportunityScore).toBeNull();
    expect(r.criteriosFaltando).toHaveLength(5);
  });

  it("redistributes the weight of missing criteria proportionally", () => {
    // equal weights, only two criteria present: (80 + 40) / 2
    const r = calcularOpportunityScore([sig("volume_busca", 80, "keyword_planner"), sig("concorrencia_anuncio", 40)]);
    expect(r.opportunityScore).toBe(60);
    expect(r.criteriosFaltando).toEqual(["engajamento_social", "tendencia_crescimento", "dor_real_publico"]);
    expect(r.fontesUsadas.sort()).toEqual(["keyword_planner", "meta_ad_library"]);
  });

  it("applies configured weights", () => {
    const weights = resolveWeights([{ criterio: "volume_busca", peso: 0.6 }, { criterio: "concorrencia_anuncio", peso: 0.2 }]);
    const r = calcularOpportunityScore([sig("volume_busca", 100, "keyword_planner"), sig("concorrencia_anuncio", 0)], weights);
    expect(r.opportunityScore).toBe(75);
  });

  it("uses the latest signal per source and ignores out-of-range values", () => {
    const r = calcularOpportunityScore([
      sig("volume_busca", 10, "keyword_planner", "2026-01-01T00:00:00Z"),
      sig("volume_busca", 90, "keyword_planner", "2026-02-01T00:00:00Z"),
      sig("concorrencia_anuncio", 150),
    ]);
    expect(r.opportunityScore).toBe(90);
    expect(r.criteriosUsados).toEqual(["volume_busca"]);
  });

  it("describes coverage for the UI", () => {
    expect(describeCoverage(["volume_busca", "concorrencia_anuncio", "tendencia_crescimento", "dor_real_publico"], ["engajamento_social"]))
      .toBe("Nota calculada com 4 de 5 critérios — falta: engajamento social");
  });
});

describe("normalization", () => {
  it("maps search volume on a log scale", () => {
    expect(normalizeSearchVolume(999_999)?.value).toBe(100);
    expect(normalizeSearchVolume(-1)).toBeNull();
  });
  it("treats the configured 20-60 ad range as healthy", () => {
    expect(normalizeAdCompetition(10)?.value).toBe(50);
    expect(normalizeAdCompetition(40)?.value).toBe(100);
    expect(normalizeAdCompetition(120)?.value).toBe(50);
    expect(normalizeAdCompetition(null)).toBeNull();
  });
  it("maps trend change -100..100 to 0..100", () => {
    expect(normalizeTrendChange(0)?.value).toBe(50);
    expect(normalizeTrendChange(null)).toBeNull();
  });
});

const offer: EngineOffer = { id: "o1", organizationId: "org", projectId: "p", offerName: "Curso presente Dia das Mães", countryCode: "BR", source: "Meta Ad Library", activeDistinctAds: 40, lastSeenAt: at };

describe("MarketSignalCollector", () => {
  it("only collects from observed records of known sources", () => {
    const signals = collectSignals(offer, [
      { id: "a", source: "Google Keyword Planner", sourceUrl: null, observedAt: at, adAgeDays: null, demandValue: 1000, demandUnit: "monthly_searches", evidenceStatus: "OBSERVADO" },
      { id: "b", source: "Google Keyword Planner", sourceUrl: null, observedAt: at, adAgeDays: null, demandValue: 9000, demandUnit: "monthly_searches", evidenceStatus: "ESTIMADO" },
      { id: "c", source: "fonte desconhecida", sourceUrl: null, observedAt: at, adAgeDays: null, demandValue: 9000, demandUnit: "monthly_searches", evidenceStatus: "OBSERVADO" },
    ]);
    expect(signals.map((s) => `${s.fonte}:${s.criterio}`).sort()).toEqual(["keyword_planner:volume_busca", "meta_ad_library:concorrencia_anuncio"]);
    expect(signals.every((s) => s.sourceRef.length > 0)).toBe(true);
  });
  it("maps source names without guessing", () => {
    expect(mapSourceName("Meta Ad Library")).toBe("meta_ad_library");
    expect(mapSourceName("algo")).toBeNull();
  });
  it("marks only Meta Ad Library as an active ingestion path", () => {
    expect(sourceReadiness().filter((s) => s.status === "ativa_via_mineracao").map((s) => s.source)).toEqual(["meta_ad_library"]);
  });
});

describe("SeasonalityMatcher", () => {
  it("resolves rule-based dates", () => {
    expect(resolveEventDate({ kind: "nth", month: 11, weekday: 5, n: 4 }, 2026).toISOString().slice(0, 10)).toBe("2026-11-27");
    expect(resolveEventDate({ kind: "nth", month: 5, weekday: 0, n: 2 }, 2027).toISOString().slice(0, 10)).toBe("2027-05-09");
  });
  it("matches broad events in the window and requires a country", () => {
    const m = matchSeasonality({ offerName: "Curso de inglês", countryCode: "BR" }, new Date("2026-10-23T00:00:00Z"), 60);
    expect(m.map((x) => x.event)).toEqual(["Black Friday", "Cyber Monday", "Natal"]);
    expect(matchSeasonality({ offerName: "Curso", countryCode: null }, new Date("2026-10-23T00:00:00Z"))).toEqual([]);
  });
});

describe("GeoDemandIndex + engine pipeline", () => {
  it("builds per-country intensity only where signals exist", () => {
    const rows = buildGeoDemandIndex([{ ...sig("volume_busca", 70, "keyword_planner"), paisCodigo: "US" }, sig("concorrencia_anuncio", 50)], "BR", resolveWeights([]));
    expect(rows.find((r) => r.countryCode === "US")?.intensity).toBe(70);
    expect(rows.find((r) => r.countryCode === "BR")?.intensity).toBe(50);
    expect(buildGeoDemandIndex([sig("volume_busca", 70)], null, resolveWeights([]))).toEqual([]);
  });
  it("aggregates regions with the strongest intensity", () => {
    const agg = aggregateGeoDemand([
      { country_code: "BR", intensity: 40, sources_used: ["meta_ad_library"], updated_at: at },
      { country_code: "BR", intensity: 80, sources_used: ["keyword_planner"], updated_at: at },
    ]);
    expect(agg[0]).toMatchObject({ countryCode: "BR", intensity: 80, offers: 2 });
  });
  it("produces no score and no globe rows for an offer without signals", () => {
    const r = computeOfferIntelligence({ offer: { ...offer, activeDistinctAds: null }, observations: [], storedSignals: [], weights: resolveWeights([]) });
    expect(r.score).toBeNull();
    expect(r.geo).toEqual([]);
  });
  it("scores an offer with real Ad Library data", () => {
    const r = computeOfferIntelligence({ offer, observations: [], storedSignals: [], weights: resolveWeights([]), now: new Date("2026-04-20T00:00:00Z") });
    expect(r.score?.opportunityScore).toBe(100);
    expect(r.score?.criteriosFaltando).toHaveLength(4);
    expect(r.score?.seasonal.some((s) => s.event === "Dia das Mães" && s.matchType === "palavra-chave")).toBe(true);
    expect(r.geo).toEqual([{ countryCode: "BR", intensity: 100, sourcesUsed: ["meta_ad_library"], signalCount: 1 }]);
  });
});
