import { describe, expect, it } from "vitest";
import { RESEARCH_COUNTRIES, buildForecastRequest, parseForecast, parseHistorical, parseIdeas, parseResearchTerms } from "./keyword-research";

const months = [["APRIL", 100], ["MAY", 100], ["JUNE", 100], ["JULY", 200], ["AUGUST", 200], ["SEPTEMBER", 200]].map(([m, v]) => ({ month: m, year: "2026", monthlySearches: String(v) }));

describe("Pesquisa de demanda (Planejador do Google Ads)", () => {
  it("aceita até 10 palavras únicas e recusa o resto", () => {
    expect(parseResearchTerms("Air Fryer, air fryer\nfone").terms).toEqual(["air fryer", "fone"]);
    expect(parseResearchTerms("  ").error).toContain("pelo menos uma");
    expect(parseResearchTerms(Array.from({ length: 11 }, (_, i) => `p${i}`).join(",")).error).toContain("no máximo 10");
  });

  it("oferece os 38 países com idioma conhecido", () => {
    expect(RESEARCH_COUNTRIES).toHaveLength(38);
    expect(RESEARCH_COUNTRIES).toContain("BR");
  });

  it("palavra que o Google não devolveu fica sem volume (nunca zero inventado)", () => {
    const rows = parseHistorical({ results: [{ text: "air fryer", keywordMetrics: { avgMonthlySearches: "1220000", competition: "HIGH", monthlySearchVolumes: months, lowTopOfPageBidMicros: "408303", highTopOfPageBidMicros: "1732577" } }] }, ["air fryer", "palavra rara"]);
    expect(rows[0]).toMatchObject({ avgMonthlySearches: 1220000, competition: "alta", trend: "alta", lowBid: 0.408303 });
    expect(rows[0]!.months.map((m) => m.label)).toEqual(["04/26", "05/26", "06/26", "07/26", "08/26", "09/26"]);
    expect(rows[1]).toMatchObject({ term: "palavra rara", avgMonthlySearches: null, trend: null });
  });

  it("ideias: tira as palavras pesquisadas e as sem volume, maior primeiro", () => {
    const ideas = parseIdeas({ results: [{ text: "air fryer", keywordIdeaMetrics: { avgMonthlySearches: "9" } }, { text: "b", keywordIdeaMetrics: { avgMonthlySearches: "10" } }, { text: "c", keywordIdeaMetrics: { avgMonthlySearches: "50" } }, { text: "d", keywordIdeaMetrics: {} }] }, ["air fryer"]);
    expect(ideas.map((r) => r.term)).toEqual(["c", "b"]);
  });
});

describe("Previsão do Google para rascunho", () => {
  const now = new Date("2026-11-02T22:00:00Z");
  it("monta 30 dias a partir de amanhã, orçamento em micros e países com idioma", () => {
    const r = buildForecastRequest({ keywords: ["fone bluetooth", "fone bluetooth", " "], countries: ["BR", "US", "ZZ"], dailyBudgetCents: 3000, currency: "brl", now });
    if ("error" in r) throw new Error(r.error);
    const c = r.body.campaign as Record<string, unknown>;
    expect(r.body.forecastPeriod).toEqual({ startDate: "2026-11-03", endDate: "2026-12-02" });
    expect(c.biddingStrategy).toEqual({ maximizeClicksBiddingStrategy: { dailyTargetSpendMicros: "30000000" } });
    expect(c.geoTargetConstants).toEqual(["geoTargetConstants/2076", "geoTargetConstants/2840"]);
    expect(c.languageConstants).toEqual(["languageConstants/1014", "languageConstants/1000"]);
    expect(r.skippedCountries).toEqual(["ZZ"]);
    expect(r.currency).toBe("BRL");
  });
  it("sem palavra, orçamento ou país válido não consulta o Google", () => {
    expect(buildForecastRequest({ keywords: [], countries: ["BR"], dailyBudgetCents: 100, currency: "BRL", now })).toHaveProperty("error");
    expect(buildForecastRequest({ keywords: ["a"], countries: ["BR"], dailyBudgetCents: null, currency: "BRL", now })).toHaveProperty("error");
    expect(buildForecastRequest({ keywords: ["a"], countries: ["ZZ"], dailyBudgetCents: 100, currency: "BRL", now })).toHaveProperty("error");
  });
  it("lê a resposta do Google sem converter moeda", () => {
    expect(parseForecast({ campaignForecastMetrics: { averageCpcMicros: "1877155", clicks: 479.44, costMicros: "900000030" } }, "BRL", 30)).toEqual({ clicks: 479, cost: 900.00003, averageCpc: 1.877155, currency: "BRL", days: 30 });
    expect(parseForecast({}, "BRL", 30)).toBeNull();
  });
});
