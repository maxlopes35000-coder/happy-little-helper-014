import { describe, expect, it } from "vitest";
import { collectGoogleAdsPlanner, googleAdsGeoId, parseKeywordIdeas, plannerTrend, type FetchJson } from "./collectors";
import { ISO_NUMERIC_TO_ALPHA2 } from "./iso-numeric";

const now = new Date("2026-11-02T21:00:00Z");
const months = (values: number[]) => values.map((v, i) => ({ month: ["APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER"][i], year: "2026", monthlySearches: String(v) }));
const ideas = {
  results: [
    { text: "fone bluetooth", keywordIdeaMetrics: { avgMonthlySearches: "90500", competition: "HIGH", monthlySearchVolumes: months([100, 100, 100, 130, 130, 130]), lowTopOfPageBidMicros: "276153", highTopOfPageBidMicros: "1355577" } },
    { text: "air fryer", keywordIdeaMetrics: { avgMonthlySearches: "1220000", competition: "HIGH", monthlySearchVolumes: months([100, 100, 100, 100, 100, 100]) } },
    { text: "sem volume", keywordIdeaMetrics: {} },
    { text: "zero", keywordIdeaMetrics: { avgMonthlySearches: "0" } },
  ],
};

describe("Google Ads — Planejador de Palavras-chave", () => {
  it("usa o código de país do Google Ads (2000 + código numérico ISO)", () => {
    expect(googleAdsGeoId("BR", ISO_NUMERIC_TO_ALPHA2)).toBe(2076);
    expect(googleAdsGeoId("US", ISO_NUMERIC_TO_ALPHA2)).toBe(2840);
    expect(googleAdsGeoId("XX", ISO_NUMERIC_TO_ALPHA2)).toBeNull();
  });

  it("tendência compara os 3 últimos meses com os 3 anteriores; menos de 6 meses = sem tendência", () => {
    expect(plannerTrend(months([100, 100, 100, 130, 130, 130]))).toBe("alta");
    expect(plannerTrend(months([100, 100, 100, 80, 80, 80]))).toBe("baixa");
    expect(plannerTrend(months([100, 100, 100, 110, 110, 110]))).toBe("estavel");
    expect(plannerTrend(months([100, 100]))).toBeNull();
  });

  it("guarda a média mensal do Google, ordena pelo volume e ignora palavras sem volume", () => {
    const rows = parseKeywordIdeas(ideas, "BR", now.toISOString(), "BRL");
    expect(rows.map((r) => r.term)).toEqual(["air fryer", "fone bluetooth"]);
    expect(rows[1]).toMatchObject({ signal_type: "busca", value: 90500, trend: "alta", source_type: "observado", natural_key: "gads:BR:2026-09:fone-bluetooth" });
    expect(rows[1]!.methodology).toContain("0.28–1.36 BRL");
    expect(parseKeywordIdeas({ error: "x" }, "BR", now.toISOString(), null)).toEqual([]);
  });

  it("sem a conexão do Google Ads não chama nada", async () => {
    let called = false;
    const out = await collectGoogleAdsPlanner({ fetchJson: async () => { called = true; return null; }, now, validCountries: new Set(["BR"]), env: () => undefined, sleep: async () => {} }, ISO_NUMERIC_TO_ALPHA2);
    expect(called).toBe(false);
    expect(out.signals).toEqual([]);
    expect(out.partialErrors[0]).toContain("não está conectado");
  });

  it("descobre a conta, pede ideias por país no idioma certo e respeita o passo", async () => {
    const bodies: Array<{ url: string; body: Record<string, unknown> | null }> = [];
    const fetchJson: FetchJson = async (url, init) => {
      bodies.push({ url, body: init?.body ? JSON.parse(init.body) : null });
      expect(init?.headers?.["X-Connection-Api-Key"]).toBe("conn");
      if (url.endsWith("customers:listAccessibleCustomers")) return { resourceNames: ["customers/5501210262"] };
      if (url.endsWith("googleAds:search")) return { results: [{ customer: { currencyCode: "BRL" } }] };
      return ideas;
    };
    const env = (n: string) => ({ LOVABLE_API_KEY: "lov", GOOGLE_ADS_API_KEY: "conn" } as Record<string, string>)[n];
    const out = await collectGoogleAdsPlanner({ fetchJson, now, validCountries: new Set(["BR", "PT", "MX"]), env, sleep: async () => {} }, ISO_NUMERIC_TO_ALPHA2, { offset: 0, size: 2 });
    const planning = bodies.filter((b) => b.url.includes(":generateKeywordIdeas"));
    expect(planning).toHaveLength(2);
    expect(planning[0]!.url).toContain("/customers/5501210262:generateKeywordIdeas");
    expect(planning[0]!.body).toMatchObject({ language: "languageConstants/1014", geoTargetConstants: ["geoTargetConstants/2076"] });
    expect(out.nextOffset).toBe(2);
    expect(out.signals).toHaveLength(4);
  });
});
