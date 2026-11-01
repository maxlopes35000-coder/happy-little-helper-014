import { describe, expect, it } from "vitest";
import { countUnplaced, countryName, filterGlobeCountries, sourcesIn, toGlobeCountries } from "./radar-globe";

const point = (countryCode: string, intensity: number, sources: string[] = ["meta_ad_library"]) =>
  ({ countryCode, intensity, offers: 1, sources, updatedAt: "2026-10-30T10:00:00Z" });

describe("globo do radar", () => {
  it("país com índice mas sem posição no mapa continua na lista e é contado", () => {
    const list = toGlobeCountries([point("BR", 80), point("XK", 60)]);
    expect(list.map((c) => c.countryCode)).toEqual(["BR", "XK"]);
    expect(list.find((c) => c.countryCode === "XK")?.placed).toBe(false);
    expect(countUnplaced(list)).toBe(1);
  });

  it("faixas seguem o índice: 75+ muito quente, 50+ quente, 25+ morno, abaixo frio", () => {
    const list = toGlobeCountries([point("US", 75), point("PT", 50), point("ES", 25), point("FR", 24.9)]);
    expect(list.map((c) => c.band)).toEqual(["muito_quente", "quente", "morno", "frio"]);
  });

  it("filtra por faixa e por fonte sem alterar o índice", () => {
    const list = toGlobeCountries([point("BR", 90, ["meta_ad_library"]), point("US", 30, ["google_trends"]), point("MX", 80, ["google_trends"])]);
    expect(filterGlobeCountries(list, { band: "muito_quente" }).map((c) => c.countryCode)).toEqual(["BR", "MX"]);
    expect(filterGlobeCountries(list, { source: "google_trends" }).map((c) => c.countryCode)).toEqual(["MX", "US"]);
    expect(filterGlobeCountries(list, { band: "todas", source: "todas" })).toHaveLength(3);
    expect(filterGlobeCountries(list, { band: "muito_quente" })[0]?.intensity).toBe(90);
    expect(sourcesIn(list)).toEqual(["google_trends", "meta_ad_library"]);
  });

  it("sem dados, nada é inventado", () => {
    expect(toGlobeCountries([])).toEqual([]);
  });

  it("nome do país em português, com código como reserva", () => {
    expect(countryName("br")).toBe("Brasil");
    expect(countryName("ZZZ")).toBe("ZZZ");
  });
});
