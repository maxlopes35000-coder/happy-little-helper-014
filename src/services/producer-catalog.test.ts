import { describe, expect, it } from "vitest";
import {
  CATALOG_CATEGORIES, EMPTY_CATALOG_FILTERS, TOP5_HEADING,
  buildBaseOpportunityCatalog, computeTop5Opportunities, filterOpportunities,
  mergeHybridCatalog, paginateOpportunities, type ObservedRadarOfferRow,
} from "./producer-catalog";

describe("Ninja Produtora: catálogo híbrido 500+, filtros e TOP 5", () => {
  it("gera pelo menos 500 oportunidades cobrindo todas as 20 categorias sem marcar sugestões como OBSERVADO", () => {
    const base = buildBaseOpportunityCatalog();
    expect(base.length).toBeGreaterThanOrEqual(500);
    const categories = new Set(base.map((i) => i.category));
    for (const cat of CATALOG_CATEGORIES) expect(categories.has(cat)).toBe(true);
    expect(base.every((i) => i.origin !== "OBSERVADO")).toBe(true);
    expect(new Set(base.map((i) => i.id)).size).toBe(base.length);
  });

  it("mescla ofertas observadas reais do Radar com deduplicação e preserva origem", () => {
    const obs: ObservedRadarOfferRow[] = [
      {
        id: "rad-1", offer_name: "Kit Planejamento Semanal", category: "Produtividade",
        country_code: "BR", source: "meta_ad_library", source_url: "https://example.com/ad",
        last_seen_at: "2026-12-01T10:00:00Z", saturation_label: "Baixa", active_distinct_ads: 6,
        offer_type: "digital", analysis_summary: "Anúncio ativo com ângulo de rotina.",
      },
      {
        id: "rad-dup", offer_name: "kit planejamento semanal", category: "Produtividade",
        country_code: "BR", source: "meta_ad_library", source_url: null,
        last_seen_at: "2026-12-01T10:00:00Z", saturation_label: "Baixa", active_distinct_ads: 2,
        offer_type: "digital", analysis_summary: null,
      },
    ];
    const merged = mergeHybridCatalog(obs, []);
    const matched = merged.filter((m) => m.title.toLowerCase() === "kit planejamento semanal");
    expect(matched).toHaveLength(1);
    expect(matched[0]?.origin).toBe("OBSERVADO");
    expect(matched[0]?.competition).toBe("baixa");
  });

  it("mesmo produto achado por três fontes vira uma oportunidade só, com as fontes e a observação mais recente", () => {
    const row = (id: string, source: string, name: string, url: string | null, seen: string): ObservedRadarOfferRow => ({
      id, offer_name: name, category: "Produtividade", country_code: "BR", source, source_url: url,
      last_seen_at: seen, saturation_label: null, active_distinct_ads: 1, offer_type: "digital", analysis_summary: null,
    });
    const merged = mergeHybridCatalog([
      row("a", "meta_ad_library", "Planner Digital 2027", "https://hotmart.com/p/planner?utm_source=fb", "2026-12-01T10:00:00Z"),
      row("b", "exa_ai", "Planner Digital 2027", null, "2026-12-02T10:00:00Z"),
      row("c", "google_trends", "Planner 2027 (página)", "https://www.hotmart.com/p/planner/", "2026-11-30T10:00:00Z"),
    ], [], []);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.alsoSeenIn).toEqual(["Radar (exa_ai)", "Radar (google_trends)"]);
    expect(merged[0]?.observedAt).toBe("2026-12-02T10:00:00Z");
  });

  it("não classifica sugestões sem evidência como baixa concorrência observada", () => {
    const base = buildBaseOpportunityCatalog();
    const lowComp = filterOpportunities(base, { ...EMPTY_CATALOG_FILTERS, quick: "baixa_concorrencia" });
    expect(lowComp).toHaveLength(0);
  });

  it("pagina sem carregar centenas de itens de uma vez e combina filtros", () => {
    const base = buildBaseOpportunityCatalog();
    const filtered = filterOpportunities(base, { ...EMPTY_CATALOG_FILTERS, quick: "fisicos", country: "BR" });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((i) => i.productKind === "fisico_afiliado" && i.country === "BR")).toBe(true);
    const page1 = paginateOpportunities(base, 1, 24);
    expect(page1.items).toHaveLength(24);
    expect(page1.totalPages).toBeGreaterThanOrEqual(21);
  });

  it("calcula TOP 5 explicável priorizando evidência real e usando nomenclatura correta", () => {
    expect(TOP5_HEADING).toBe("TOP 5 OPORTUNIDADES ANALISADAS PELO NINJA PROMAX");
    const obs: ObservedRadarOfferRow[] = [{
      id: "rad-top", offer_name: "Planilha Financeira Simples", category: "Planilhas",
      country_code: "BR", source: "google_ads_planner", source_url: null,
      last_seen_at: "2026-12-01T12:00:00Z", saturation_label: "Baixa", active_distinct_ads: 9,
      offer_type: "digital", analysis_summary: "Demanda recorrente observada.",
    }];
    const top5 = computeTop5Opportunities(mergeHybridCatalog(obs, []));
    expect(top5).toHaveLength(5);
    expect(top5[0]?.rank).toBe(1);
    expect(top5[0]?.opportunity.origin).toBe("OBSERVADO");
    expect(top5[0]?.score).toBeGreaterThan(top5[4]?.score ?? 0);
    expect(top5[0]?.sourcesUsed[0]).toContain("google_ads_planner");
  });
});