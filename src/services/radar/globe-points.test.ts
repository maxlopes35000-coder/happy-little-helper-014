import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, DEMO_POINTS, buildGlobePoints, detectWebGL, limitPoints, performanceModeFromEffects, pointsForMode, type CountryRef, type GlobeViewRow, type LayerId, type RadarOffer } from "./globe-points";

const now = new Date("2026-11-01T20:00:00Z");
const countries: CountryRef[] = [
  { iso2: "BR", name_pt: "Brasil", lat: -10, lng: -55, languages: ["por"], continent: "Américas" },
  { iso2: "US", name_pt: "Estados Unidos", lat: 38, lng: -97, languages: ["eng"], continent: "Américas" },
  { iso2: "PT", name_pt: "Portugal", lat: 39.5, lng: -8, languages: ["por"], continent: "Europa" },
];
const row = (over: Partial<GlobeViewRow>): GlobeViewRow => ({ iso2: "BR", name_pt: "Brasil", lat: -10, lng: -55, layer: "interesse", signals: 10, last_collected_at: "2026-11-01T19:00:00Z", sources: ["wikimedia_interesse"], cadence_minutes: 1440, trend_up: 0, trend_stable: 0, trend_down: 0, next_date: null, ...over });
const all = new Set<LayerId>(["ofertas", "datas", "interesse", "video", "busca", "anuncios", "vendas"]);
const offer = (over: Partial<RadarOffer>): RadarOffer => ({ id: "o1", name: "Curso", countryCode: "BR", offerType: "infoproduto", category: null, score: 70, trend: "alta", lastSeenAt: "2026-11-01T10:00:00Z", missingCriteria: [], ...over });

describe("buildGlobePoints", () => {
  it("draws nothing without real rows (no invented points)", () => {
    expect(buildGlobePoints({ rows: [], offers: [], countries, layers: all, filters: DEFAULT_FILTERS, now }).points).toEqual([]);
  });

  it("places offers on their country and colors by trend — never red", () => {
    const r = buildGlobePoints({ rows: [], offers: [offer({}), offer({ id: "o2", countryCode: "US", trend: "baixa", score: 40 })], countries, layers: all, filters: DEFAULT_FILTERS, now });
    expect(r.points.find((p) => p.iso2 === "BR")?.color).toBe("verde");
    expect(r.points.find((p) => p.iso2 === "US")?.color).toBe("azul");
    for (const p of r.points) expect(["prata", "ambar", "verde", "azul"]).toContain(p.color);
  });

  it("counts offers without country instead of guessing a position", () => {
    const r = buildGlobePoints({ rows: [], offers: [offer({ countryCode: null })], countries, layers: all, filters: DEFAULT_FILTERS, now });
    expect(r.points).toHaveLength(0);
    expect(r.offersWithoutCountry).toBe(1);
  });

  it("marks dates within 14 days as attention (amber) and respects the dates filter", () => {
    const near = row({ layer: "data", next_date: "2026-11-10", sources: ["nager_feriados"] });
    const far = row({ iso2: "US", name_pt: "EUA", layer: "data", next_date: "2026-12-20", sources: ["nager_feriados"] });
    const r = buildGlobePoints({ rows: [near, far], offers: [], countries, layers: all, filters: DEFAULT_FILTERS, now });
    expect(r.points.find((p) => p.iso2 === "BR")?.color).toBe("ambar");
    expect(r.points.find((p) => p.iso2 === "US")?.color).toBe("prata");
    const r7 = buildGlobePoints({ rows: [near, far], offers: [], countries, layers: all, filters: { ...DEFAULT_FILTERS, datesWithinDays: 7 }, now });
    expect(r7.points).toHaveLength(0);
  });

  it("switches off stale points (older than 2x the cadence)", () => {
    const r = buildGlobePoints({ rows: [row({ last_collected_at: "2026-10-29T00:00:00Z" })], offers: [], countries, layers: all, filters: DEFAULT_FILTERS, now });
    expect(r.points).toHaveLength(0);
    expect(r.stale).toHaveLength(1);
  });

  it("hides layers that are turned off and filters by language and score", () => {
    const rows = [row({}), row({ iso2: "US", name_pt: "EUA" })];
    expect(buildGlobePoints({ rows, offers: [], countries, layers: new Set(["ofertas"]), filters: DEFAULT_FILTERS, now }).points).toHaveLength(0);
    expect(buildGlobePoints({ rows, offers: [], countries, layers: all, filters: { ...DEFAULT_FILTERS, language: "por" }, now }).points.map((p) => p.iso2)).toEqual(["BR"]);
    expect(buildGlobePoints({ rows: [], offers: [offer({ score: 30 })], countries, layers: all, filters: { ...DEFAULT_FILTERS, minScore: 50 }, now }).points).toHaveLength(0);
  });
});

describe("demo mode", () => {
  it("never mixes demo and real points", () => {
    const real = buildGlobePoints({ rows: [row({})], offers: [], countries, layers: all, filters: DEFAULT_FILTERS, now }).points;
    expect(pointsForMode(real, true).every((p) => p.demo)).toBe(true);
    expect(pointsForMode([...real, ...DEMO_POINTS], false).some((p) => p.demo)).toBe(false);
  });
});

describe("performance and WebGL", () => {
  it("limits points per mode", () => {
    const many = Array.from({ length: 500 }, (_, i) => ({ ...DEMO_POINTS[0]!, key: `k${i}` }));
    expect(limitPoints(many, "completo")).toHaveLength(400);
    expect(limitPoints(many, "reduzido")).toHaveLength(150);
  });
  it("reduced motion downgrades the full mode", () => {
    expect(performanceModeFromEffects("full", true)).toBe("reduzido");
    expect(performanceModeFromEffects("off", false)).toBe("desligado");
  });
  it("tries every WebGL flavor before falling back to 2D", () => {
    expect(detectWebGL((k) => (k === "experimental-webgl" ? {} : null))).toBe("experimental-webgl");
    expect(detectWebGL((k) => { if (k === "webgl2") throw new Error("x"); return k === "webgl" ? {} : null; })).toBe("webgl");
    expect(detectWebGL(() => null)).toBeNull();
  });
});

import { contextValue as _cv } from "./globe-points";
describe("camadas de contexto (Banco Mundial)", () => {
  it("valor ausente não vira zero", () => { expect(_cv("renda", null)).toBeNull(); expect(_cv("internet", NaN)).toBeNull(); });
  it("internet 80% tem tamanho 0.8", () => { expect(_cv("internet", 80)!.size).toBeCloseTo(0.8); });
  it("renda maior → marcador maior", () => { expect(_cv("renda", 50000)!.size).toBeGreaterThan(_cv("renda", 2000)!.size); });
});
