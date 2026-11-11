import { describe, expect, it } from "vitest";
import { BR_UFS, matchStateGeoIds, rankStates } from "./state-search";

describe("procura por estado", () => {
  it("tem as 27 UFs", () => { expect(BR_UFS).toHaveLength(27); });
  it("casa só estados do Brasil pelo nome, ignorando cidade e outro país", () => {
    const m = matchStateGeoIds({ geoTargetConstantSuggestions: [
      { geoTargetConstant: { id: "20106", name: "State of Sao Paulo", countryCode: "BR", targetType: "State" } },
      { geoTargetConstant: { id: "1001773", name: "São Paulo", countryCode: "BR", targetType: "City" } },
      { geoTargetConstant: { id: "999", name: "Bahia", countryCode: "PT", targetType: "State" } },
      { geoTargetConstant: { id: "20089", name: "Federal District", countryCode: "BR", targetType: "State" } },
      { geoTargetConstant: { id: "20090", name: "Distrito Federal", countryCode: "BR", targetType: "Federal District" } },
    ] });
    expect(m.get("SP")).toBe("20106");
    expect(m.get("DF")).toBe("20090");
    expect(m.has("BA")).toBe(false);
  });
  it("estado sem número fica fora do ranking, nunca vira zero", () => {
    const r = rankStates([{ uf: "SP", nome: "São Paulo", volume: 1000 }, { uf: "RJ", nome: "Rio de Janeiro", volume: 250 }, { uf: "AC", nome: "Acre", volume: null }]);
    expect(r.ranking.map((x) => x.uf)).toEqual(["SP", "RJ"]);
    expect(r.ranking[1]!.intensidade).toBe(0.25);
    expect(r.semDado).toEqual(["AC"]);
  });
});
