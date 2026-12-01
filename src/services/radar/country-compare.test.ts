import { describe, expect, it } from "vitest";
import { buildCountryComparison, compareLeaders, parseCompareParam, topMarketOpportunities, type CompareSignal } from "./country-compare";

const sig = (p: Partial<CompareSignal>): CompareSignal => ({ country_code: "BR", signal_type: "contexto", term: "Usuários de internet", value: 1, unit: null, window_label: "2024", collected_at: "2026-11-01T00:00:00Z", source_name: "Banco Mundial", source_url: null, methodology: "m", ...p });
const base = { offers: [], nextDates: {}, youtubeConnected: true };
const two = [{ iso2: "BR", name: "Brasil" }, { iso2: "PT", name: "Portugal" }];

describe("comparar países — Bloco 3", () => {
  it("lê ?paises= com no máximo 3 códigos válidos e sem repetição", () => {
    expect(parseCompareParam("br, pt,BR,xyz,us,mx")).toEqual(["BR", "PT", "US"]);
    expect(parseCompareParam(undefined)).toEqual([]);
    expect(parseCompareParam(42)).toEqual([]);
  });

  it("índice de demanda e melhor oportunidade vêm do Radar de Mercado com selo ESTIMADO", () => {
    const rows = buildCountryComparison({
      ...base, countries: two, signals: [],
      demand: [{ countryCode: "BR", intensity: 72.4, offers: 3, sources: ["google_trends"], updatedAt: "2026-11-30T10:00:00Z" }],
      marketScores: [
        { countryCode: "BR", offerName: "Curso A", score: { value: 61, sourcesUsed: ["x"], criteriaUsed: ["busca"], missingCriteria: [], calculatedAt: "2026-11-30T10:00:00Z" } },
        { countryCode: "BR", offerName: "Curso B", score: { value: 83, sourcesUsed: ["x"], criteriaUsed: ["busca"], missingCriteria: ["preço"], calculatedAt: "2026-11-30T10:00:00Z" } },
        { countryCode: "BR", offerName: "Sem nota", score: null },
      ],
    });
    expect(rows[0]!.cells.demanda).toMatchObject({ value: "72/100 · 3 oferta(s)", badge: "ESTIMADO", num: 72.4 });
    expect(rows[0]!.cells.melhor_oportunidade).toMatchObject({ value: "Curso B · 83/100", badge: "ESTIMADO", num: 83 });
    expect(rows[0]!.cells.melhor_oportunidade.method).toContain("faltando: preço");
    expect(rows[1]!.cells.demanda).toMatchObject({ value: "—", badge: "INDISPONÍVEL" });
  });

  it("sem dados carregados do Radar de Mercado mostra AGUARDANDO CONEXÃO, nunca zero", () => {
    const rows = buildCountryComparison({ ...base, countries: two, signals: [] });
    expect(rows[0]!.cells.demanda).toMatchObject({ value: "—", badge: "AGUARDANDO CONEXÃO" });
    expect(rows[0]!.cells.melhor_oportunidade.num ?? null).toBeNull();
  });

  it("marca líder só quando 2+ países têm número real e o maior é único", () => {
    const rows = buildCountryComparison({
      ...base, countries: [...two, { iso2: "US", name: "EUA" }],
      signals: [sig({ value: 84 }), sig({ country_code: "PT", value: 90 }), sig({ country_code: "US", value: 90 }), sig({ term: "Renda por habitante", value: 10000 }), sig({ country_code: "US", term: "Renda por habitante", value: 80000 })],
    });
    const leaders = compareLeaders(rows);
    expect(leaders.internet).toBeUndefined(); // empate PT/US
    expect(leaders.renda).toBe("US");
    expect(leaders.demanda).toBeUndefined(); // nenhum dado
  });

  it("um único país com número não vira líder", () => {
    const rows = buildCountryComparison({ ...base, countries: two, signals: [sig({ value: 84 })] });
    expect(compareLeaders(rows).internet).toBeUndefined();
  });
});

describe("oportunidades por país no painel do globo", () => {
  const sc = (v: number) => ({ value: v, sourcesUsed: [], criteriaUsed: [], missingCriteria: [], calculatedAt: "2026-11-30T00:00:00Z" });
  it("só ofertas do país, com nota real, da maior para a menor, limitado", () => {
    const rows = [
      { countryCode: "br", offerName: "a", score: sc(40) },
      { countryCode: "BR", offerName: "b", score: sc(90) },
      { countryCode: "BR", offerName: "c", score: null },
      { countryCode: "PT", offerName: "d", score: sc(99) },
      { countryCode: "BR", offerName: "e", score: sc(70) },
    ];
    expect(topMarketOpportunities(rows, "BR", 2).map((o) => o.offerName)).toEqual(["b", "e"]);
    expect(topMarketOpportunities(rows, "MX")).toEqual([]);
  });
});
