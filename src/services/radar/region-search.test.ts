import { describe, expect, it } from "vitest";
import { REGION_SETS, BR_CAPITAIS, matchRegionGeoIds, matchCityGeoIds, parseCidades, estadoNome } from "./region-search";
import { languageFor } from "@/services/keyword-research";

describe("estados de outros países e cidades", () => {
  it("listas completas", () => {
    expect(REGION_SETS.US!.regioes).toHaveLength(51);
    expect(REGION_SETS.MX!.regioes).toHaveLength(32);
    expect(REGION_SETS.PT!.regioes).toHaveLength(20);
    expect(Object.keys(BR_CAPITAIS)).toHaveLength(27);
  });
  it("todos os países oferecidos têm idioma na pesquisa", () => {
    for (const c of Object.keys(REGION_SETS)) expect(languageFor(c)).not.toBeNull();
  });
  it("casa estado só do país e não cidade", () => {
    const m = matchRegionGeoIds({ geoTargetConstantSuggestions: [
      { geoTargetConstant: { id: 1, name: "New York", countryCode: "US", targetType: "City" } },
      { geoTargetConstant: { id: 2, name: "New York", countryCode: "US", targetType: "State" } },
      { geoTargetConstant: { id: 3, name: "Texas", countryCode: "MX", targetType: "State" } },
    ] }, "US", REGION_SETS.US!.regioes);
    expect(m.get("NY")).toBe("2");
    expect(m.has("TX")).toBe(false);
  });
  it("cidade homônima de outro estado é recusada", () => {
    const m = matchCityGeoIds({ geoTargetConstantSuggestions: [
      { geoTargetConstant: { id: 10, name: "Santa Maria", countryCode: "BR", targetType: "City", canonicalName: "Santa Maria,State of Rio Grande do Sul,Brazil" } },
      { geoTargetConstant: { id: 11, name: "Campinas", countryCode: "BR", targetType: "City", canonicalName: "Campinas,State of Sao Paulo,Brazil" } },
    ] }, "BR", "São Paulo", ["Santa Maria", "Campinas"]);
    expect(m.get("Campinas")).toBe("11");
    expect(m.has("Santa Maria")).toBe(false);
  });
  it("lista de cidades limitada a 6 e sem repetição", () => {
    expect(parseCidades("Campinas, campinas, Santos").cidades).toEqual(["Campinas", "Santos"]);
    expect(parseCidades("a1,b2,c3,d4,e5,f6,g7").erro).not.toBeNull();
    expect(estadoNome("BR", "SP")).toBe("São Paulo");
  });
});
