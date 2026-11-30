import { describe, expect, it } from "vitest";
import {
  bcbSgsRecentUrl,
  ibgeSidraUrl,
  parseBcbSgs,
  isIsoReferenceDate,
  parseIbgeLocalidades,
  parseIbgeSidra,
} from "./public-data-adapters";

const collectedAt = "2026-11-30T12:00:00.000Z";

describe("IBGE SIDRA public adapter", () => {
  it("preserves official geography and reference period, parsing Brazilian decimal values", () => {
    const rows = parseIbgeSidra([
      ["Município (Código)", "Município", "Ano", "Variável", "Valor"],
      ["3550308", "São Paulo", "2024", "População estimada", "11.451.245"],
      ["3304557", "Rio de Janeiro", "2024", "População estimada", "-"],
    ], { tableId: "6579", variableId: "9324", period: "2024", collectedAt, sourceUrl: "https://apisidra.ibge.gov.br/values/t/6579/n6/v/9324/p/2024" });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sourceId: "ibge_sidra", geoCode: "3550308", geoLabel: "São Paulo", referencePeriod: "2024", value: 11451245 });
  });

  it("rejects malformed payloads and does not turn missing values into zero", () => {
    expect(parseIbgeSidra({ data: [] }, { tableId: "1", variableId: "1", period: "2024", collectedAt, sourceUrl: "https://example.org" })).toEqual([]);
    expect(parseIbgeSidra([["Valor"], ["-"], [""]], { tableId: "1", variableId: "1", period: "2024", collectedAt, sourceUrl: "https://example.org" })).toEqual([]);
  });

  it("builds validated SIDRA URLs", () => {
    expect(ibgeSidraUrl("6579", "9324", "2024", "N6")).toBe("https://apisidra.ibge.gov.br/values/t/6579/n/n6/all/v/9324/p/2024");
    expect(ibgeSidraUrl("6579", "9324", "last 1", "N6")).toContain("/n/n6/all/v/9324/p/last%201");
    expect(() => ibgeSidraUrl("6579?x=1", "9324", "2024")).toThrow();
  });
});

describe("IBGE Localidades adapter", () => {
  it("normalizes municipalities and ignores malformed records", () => {
    const rows = parseIbgeLocalidades([
      { id: 5106752, nome: "Pontes e Lacerda", microrregiao: { mesorregiao: { UF: { sigla: "MT" } } } },
      { id: null, nome: "Inválido" },
    ], collectedAt, "https://servicodados.ibge.gov.br/api/v1/localidades/municipios");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sourceId: "ibge_localidades", geoCode: "5106752", geoLabel: "Pontes e Lacerda - MT", unit: null });
  });
});

describe("Banco Central SGS adapter", () => {
  it("parses Brazilian dates and decimal commas without confusing reference date with collection date", () => {
    const rows = parseBcbSgs([
      { data: "28/11/2026", valor: "5,4321" },
      { data: "bad-date", valor: "2" },
      { data: "31/02/2026", valor: "9,99" },
      { data: "29/11/2026", valor: "not-a-number" },
    ], { seriesCode: 1, label: "Taxa", unit: "%", collectedAt, sourceUrl: "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados" });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sourceId: "bcb_sgs", geoCode: "BR", referencePeriod: "2026-11-28", value: 5.4321, collectedAt });
  });

  it("rejects impossible calendar dates instead of normalizing them", () => {
    expect(isIsoReferenceDate("2026-02-28")).toBe(true);
    expect(isIsoReferenceDate("2026-02-31")).toBe(false);
  });

  it("validates series and observation window", () => {
    expect(bcbSgsRecentUrl(432, 90)).toContain("/bcdata.sgs.432/dados/ultimos/90");
    expect(() => bcbSgsRecentUrl(0)).toThrow();
    expect(() => bcbSgsRecentUrl(432, 500)).toThrow();
  });
});
