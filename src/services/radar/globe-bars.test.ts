import { describe, expect, it } from "vitest";
import { calorDeProcura, avaliarOferta, categoriaOferta, construirBarras, contarPorAvaliacao, filtrarBarras, FILTRO_PADRAO } from "./globe-bars";
import type { GlobePoint, RadarOffer } from "./globe-points";

const now = new Date("2026-11-11T12:00:00Z");
const pt = (over: Partial<GlobePoint>): GlobePoint => ({ key: "busca:BR", layer: "busca", iso2: "BR", name: "Brasil", lat: -10, lng: -50, color: "verde", size: 0.6, brightness: 1, count: 5, label: "5 sinal(is)", lastCollectedAt: "2026-11-11T11:00:00Z", cadenceMinutes: 60, sources: ["x"], trend: "alta", maxScore: null, nextDate: null, demo: false, ...over });
const of = (over: Partial<RadarOffer>): RadarOffer => ({ id: "1", name: "Curso", countryCode: "BR", offerType: "infoproduto", category: null, score: 80, trend: "alta", lastSeenAt: "2026-11-11T10:00:00Z", missingCriteria: [], ...over });
const countries = [{ iso2: "BR", name_pt: "Brasil", lat: -10, lng: -50 }];

describe("globe bars", () => {
  it("one bar per offer, never one per country", () => {
    const b = construirBarras({ points: [pt({})], offers: [of({ id: "a" }), of({ id: "b" }), of({ id: "c", offerType: "cápsula" })], countries, now });
    expect(b.filter((x) => x.tipo === "oferta")).toHaveLength(3);
    expect(b).toHaveLength(4);
    expect(new Set(b.map((x) => `${x.lat},${x.lng}`)).size).toBe(4);
  });
  it("classifies SaaS as digital and capsules as physical", () => {
    expect(categoriaOferta("SaaS micro app")).toBe("digital");
    expect(categoriaOferta("cápsula emagrecedora")).toBe("fisico");
  });
  it("evaluates each offer by its own data", () => {
    expect(avaliarOferta({ score: 80, trend: "alta" })).toBe("verde");
    expect(avaliarOferta({ score: 90, trend: "baixa" })).toBe("vermelho");
    expect(avaliarOferta({ score: 40, trend: "estavel" })).toBe("amarelo");
    expect(avaliarOferta({ score: null, trend: null })).toBe("prata");
  });
  it("both switches off clears the globe; physical-only hides digital", () => {
    const b = construirBarras({ points: [pt({})], offers: [of({ id: "a" }), of({ id: "c", offerType: "cápsula" })], countries, now });
    expect(filtrarBarras(b, { ...FILTRO_PADRAO, digital: false, fisico: false })).toHaveLength(0);
    const fis = filtrarBarras(b, { ...FILTRO_PADRAO, digital: false, sinais: false });
    expect(fis.map((x) => x.id)).toEqual(["o:c"]);
  });
  it("green-only filter and counts", () => {
    const b = construirBarras({ points: [pt({ trend: "baixa", color: "prata" })], offers: [of({ id: "a" })], countries, now });
    expect(filtrarBarras(b, { ...FILTRO_PADRAO, avaliacoes: ["verde"] }).map((x) => x.id)).toEqual(["o:a"]);
    expect(contarPorAvaliacao(b)).toEqual({ verde: 1, amarelo: 0, vermelho: 1, prata: 0 });
  });
  it("offers without a country never become bars", () => {
    expect(construirBarras({ points: [], offers: [of({ countryCode: null })], countries, now })).toHaveLength(0);
  });
  it("saved products become bars by their own sales number; no number = prata", () => {
    const b = construirBarras({ points: [], offers: [], countries, now, produtos: [
      { id: "x", title: "Cápsula", product_kind: "fisico", country_code: "BR", sales_signal: 100, origin: "MANUAL", updated_at: "2026-11-11T10:00:00Z" },
      { id: "y", title: "Ebook", product_kind: "info", country_code: "BR", sales_signal: null, origin: "MANUAL", updated_at: "2026-11-11T10:00:00Z" }] });
    expect(b.map((x) => [x.categoria, x.avaliacao])).toEqual([["fisico", "verde"], ["digital", "prata"]]);
  });
  it("heat uses only search rows, relative to the strongest", () => {
    const h = calorDeProcura([pt({ count: 50 }), pt({ key: "busca:AR", iso2: "AR", count: 25 }), pt({ key: "video:BR", layer: "video", count: 999 })]);
    expect(h.map((x) => x.forca)).toEqual([1, 0.5]);
  });
});
