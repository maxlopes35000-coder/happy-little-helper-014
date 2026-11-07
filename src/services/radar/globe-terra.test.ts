import { describe, expect, it } from "vitest";
import { feature } from "topojson-client";
import topo from "world-atlas/countries-110m.json";
import type { CountryRef, GlobePoint } from "./globe-points";
import { ISO_NUMERIC_TO_ALPHA2 } from "./iso-numeric";
import { buildPaisFeatures, buildSaleArcs, freshnessOpacity, initialQuality, isLive, normalizeIsoNum, pulsosFromKeys, shouldDowngrade, toTerraPontos, TERRA_MARKER_HEX, type AtlasFeature } from "./globe-terra";

const now = new Date("2026-11-07T00:00:00Z");
const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();
const pt = (o: Partial<GlobePoint>): GlobePoint => ({ key: "x", layer: "interesse", iso2: "BR", name: "Brasil", lat: -10, lng: -55, color: "prata", size: 0.5, brightness: 1, count: 1, label: "1 sinal(is)", lastCollectedAt: minsAgo(5), cadenceMinutes: 60, sources: ["s"], trend: "estavel", maxScore: null, nextDate: null, demo: false, ...o });

describe("freshness opacity", () => {
  it("follows 15 min / 2 h / 24 h steps and greys old data", () => {
    expect(freshnessOpacity(14)).toEqual({ opacity: 1, grey: false });
    expect(freshnessOpacity(120)).toEqual({ opacity: 0.8, grey: false });
    expect(freshnessOpacity(1440)).toEqual({ opacity: 0.55, grey: false });
    expect(freshnessOpacity(1441)).toEqual({ opacity: 0.28, grey: true });
    expect(freshnessOpacity(null)).toEqual({ opacity: 0.28, grey: true });
  });
  it("AO VIVO needs < 15 min AND a source that refreshes every 15 min or less", () => {
    expect(isLive(5, 60)).toBe(false);
    expect(isLive(5, 15)).toBe(true);
    expect(isLive(20, 10)).toBe(false);
  });
});

describe("markers", () => {
  it("never uses red", () => {
    for (const hex of Object.values(TERRA_MARKER_HEX)) expect(hex.toUpperCase()).not.toBe("#FF4D4D");
  });
  it("one marker per country: attention wins, score becomes value, newest freshness", () => {
    const out = toTerraPontos([
      pt({ key: "ofertas:BR", layer: "ofertas", trend: "alta", color: "verde", maxScore: 82, size: 0.82, lastCollectedAt: minsAgo(300) }),
      pt({ key: "datas:BR", layer: "datas", color: "ambar", trend: null, lastCollectedAt: minsAgo(30) }),
      pt({ key: "interesse:PT", iso2: "PT", name: "Portugal", size: 0.4 }),
    ], now);
    const br = out.find((p) => p.iso2 === "BR")!;
    expect(out).toHaveLength(2);
    expect(br.tendencia).toBe("atencao");
    expect(br.valor).toBe(0.82);
    expect(br.valorOrigem).toBe("nota");
    expect(br.frescorMin).toBe(30);
    expect(out.find((p) => p.iso2 === "PT")!.valorOrigem).toBe("volume_sinais");
  });
  it("no rows → no markers", () => {
    expect(toTerraPontos([], now)).toEqual([]);
  });
  it("pulses only real points in the pulse set", () => {
    const pts = [pt({ key: "a", iso2: "BR" }), pt({ key: "b", iso2: "US", demo: true })];
    expect(pulsosFromKeys(pts, new Set(["a", "b"]))).toEqual(["BR"]);
  });
});

describe("sale arcs", () => {
  const countries: CountryRef[] = [
    { iso2: "BR", name_pt: "Brasil", lat: -10, lng: -55, languages: [], continent: "" },
    { iso2: "PT", name_pt: "Portugal", lat: 39.5, lng: -8, languages: [], continent: "" },
  ];
  it("no base country → no arc", () => {
    expect(buildSaleArcs([{ id: "1", countryCode: "PT", paidAt: minsAgo(10) }], countries, null, now)).toEqual([]);
  });
  it("buyer country → base, skipping missing country, same country and old sales", () => {
    const arcs = buildSaleArcs([
      { id: "1", countryCode: "PT", paidAt: minsAgo(10) },
      { id: "2", countryCode: null, paidAt: minsAgo(10) },
      { id: "3", countryCode: "BR", paidAt: minsAgo(10) },
      { id: "4", countryCode: "PT", paidAt: minsAgo(2000) },
    ], countries, "BR", now);
    expect(arcs).toEqual([{ id: "venda:1", de: [39.5, -8], para: [-10, -55] }]);
  });
});

describe("country shapes ↔ platform countries", () => {
  it("normalizes numeric ids", () => {
    expect(normalizeIsoNum(76)).toBe("076");
    expect(normalizeIsoNum("076")).toBe("076");
    expect(normalizeIsoNum(undefined)).toBeNull();
    expect(normalizeIsoNum("-99")).toBeNull();
  });
  it("world-atlas 110m Brazil resolves to the Portuguese name, never the English one", () => {
    const t = topo as unknown as Parameters<typeof feature>[0] & { objects: { countries: never } };
    const fc = feature(t, t.objects.countries) as unknown as { features: AtlasFeature[] };
    const countries = Object.entries(ISO_NUMERIC_TO_ALPHA2).map(([num, iso2]) => ({ iso2, iso_num: num, name_pt: iso2 === "BR" ? "Brasil" : iso2, lat: 0, lng: 0, languages: [], continent: "" }));
    const { features, unmatched } = buildPaisFeatures(fc.features, countries);
    const br = features.find((f) => f.id === "076")!;
    expect(br.iso2).toBe("BR");
    expect(br.nome).toBe("Brasil");
    expect(br.nomeMapa).toBe("Brazil");
    // Only shapes without an official ISO numeric code stay unmatched (e.g. Kosovo, N. Cyprus, Somaliland).
    expect(unmatched.length).toBeLessThanOrEqual(5);
  });
});

describe("quality", () => {
  it("auto picks reduced on ≤ 4 cores", () => {
    expect(initialQuality("auto", 4)).toBe("reduzido");
    expect(initialQuality("auto", 8)).toBe("completo");
    expect(initialQuality("completo", 2)).toBe("completo");
  });
  it("downgrades when the 3-second FPS average is under 40", () => {
    expect(shouldDowngrade([60, 35, 38, 39])).toBe(true);
    expect(shouldDowngrade([60, 45, 40, 41])).toBe(false);
    expect(shouldDowngrade([20, 20])).toBe(false);
  });
});
