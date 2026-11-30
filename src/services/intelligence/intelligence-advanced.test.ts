import { describe, expect, it } from "vitest";
import type { CountryRef, RadarOffer } from "@/services/radar/globe-points";
import type { RadarSource } from "@/services/radar/sources";
import type { RadarCollection } from "@/lib/radar-data";
import {
  DEFAULT_RADAR_FILTERS,
  classifyOfferLifecycle,
  extractAvailableLanguages,
  filterRadarOffers,
  summarizeLifecycleCounts,
} from "./radar-advanced-filters";
import { buildCompetitiveIntelligence } from "./competitive-intelligence";
import {
  ProviderEfficiencyCache,
  shouldRefreshProvider,
  summarizeCollectionEfficiency,
} from "./cache-efficiency";

const NOW = new Date("2026-11-30T12:00:00.000Z");

const COUNTRIES: CountryRef[] = [
  { iso2: "BR", name_pt: "Brasil", lat: -14, lng: -51, languages: ["pt"], continent: "SA", iso_num: 76 },
  { iso2: "US", name_pt: "Estados Unidos", lat: 37, lng: -95, languages: ["en"], continent: "NA", iso_num: 840 },
  { iso2: "ES", name_pt: "Espanha", lat: 40, lng: -3, languages: ["es"], continent: "EU", iso_num: 724 },
];

function makeOffer(overrides: Partial<RadarOffer> = {}): RadarOffer {
  return {
    id: "o1",
    name: "Planilha Financeira",
    countryCode: "BR",
    offerType: "infoproduto",
    category: "Finanças",
    score: 72,
    trend: "alta",
    lastSeenAt: "2026-11-29T12:00:00.000Z",
    firstSeenAt: "2026-11-25T12:00:00.000Z",
    missingCriteria: [],
    entryMode: "coletado",
    source: "Google Trends",
    sourceUrl: null,
    savedProductId: null,
    ...overrides,
  };
}

describe("Fase 4 — Radar Global Avançado (ciclo de vida e filtros)", () => {
  it("classifica corretamente emergente, crescimento, estável, queda, saturação e sem base", () => {
    expect(classifyOfferLifecycle(makeOffer({ trend: "alta", firstSeenAt: "2026-11-25T12:00:00.000Z" }), NOW)).toBe("emergente");
    expect(classifyOfferLifecycle(makeOffer({ trend: "alta", firstSeenAt: "2026-10-01T12:00:00.000Z" }), NOW)).toBe("crescimento");
    expect(classifyOfferLifecycle(makeOffer({ trend: "estavel", score: 60 }), NOW)).toBe("estavel");
    expect(classifyOfferLifecycle(makeOffer({ trend: "baixa", score: 50 }), NOW)).toBe("queda");
    expect(classifyOfferLifecycle(makeOffer({ trend: "baixa", score: 25, missingCriteria: [] }), NOW)).toBe("saturacao");
    expect(classifyOfferLifecycle(makeOffer({ trend: null }), NOW)).toBe("sem_base");
  });

  it("não marca saturação quando faltam critérios reais de avaliação", () => {
    expect(classifyOfferLifecycle(makeOffer({ trend: "baixa", score: 20, missingCriteria: ["concorrencia"] }), NOW)).toBe("queda");
  });

  it("filtra por idioma, país, período e ciclo de vida", () => {
    const offers: RadarOffer[] = [
      makeOffer({ id: "1", countryCode: "BR", lastSeenAt: "2026-11-29T00:00:00.000Z", firstSeenAt: "2026-11-26T00:00:00.000Z" }),
      makeOffer({ id: "2", countryCode: "US", offerType: "fisico", trend: "estavel", lastSeenAt: "2026-10-15T00:00:00.000Z", firstSeenAt: "2026-09-01T00:00:00.000Z" }),
      makeOffer({ id: "3", countryCode: "ES", trend: "baixa", score: 20, missingCriteria: [], lastSeenAt: "2026-11-28T00:00:00.000Z" }),
    ];

    expect(extractAvailableLanguages(COUNTRIES)).toEqual(["en", "es", "pt"]);
    expect(filterRadarOffers(offers, { ...DEFAULT_RADAR_FILTERS, language: "pt" }, COUNTRIES, NOW).map((o) => o.id)).toEqual(["1"]);
    expect(filterRadarOffers(offers, { ...DEFAULT_RADAR_FILTERS, periodDays: 7 }, COUNTRIES, NOW).map((o) => o.id)).toEqual(["1", "3"]);
    expect(filterRadarOffers(offers, { ...DEFAULT_RADAR_FILTERS, lifecycle: "saturacao" }, COUNTRIES, NOW).map((o) => o.id)).toEqual(["3"]);
    expect(summarizeLifecycleCounts(offers, NOW)).toEqual({
      emergente: 1,
      crescimento: 0,
      estavel: 1,
      queda: 0,
      saturacao: 1,
      sem_base: 0,
    });
  });
});

describe("Fase 5 — Inteligência Competitiva", () => {
  it("agrupa concorrentes, argumentos recorrentes e faixas de preço sem converter moedas", () => {
    const report = buildCompetitiveIntelligence({
      now: NOW,
      ads: [
        {
          id: "a1",
          source: "manual_import",
          libraryId: "123456",
          libraryUrl: "https://www.facebook.com/ads/library/?id=123456",
          pageName: "Marca Alfa",
          mediaType: "video",
          platforms: ["instagram", "facebook"],
          structure: {
            gatilhos: ["prova social", "urgência"],
            formatoCriativo: "Vídeo curto",
            estruturaOferta: "E-book + bônus",
            entrega: "Acesso imediato",
          },
          createdAt: "2026-11-28T10:00:00.000Z",
        },
        {
          id: "a2",
          source: "manual_import",
          libraryId: "654321",
          libraryUrl: "https://www.facebook.com/ads/library/?id=654321",
          pageName: "Marca Alfa",
          mediaType: "video",
          platforms: ["instagram"],
          structure: {
            gatilhos: ["prova social"],
            formatoCriativo: "Vídeo curto",
            estruturaOferta: "E-book + bônus",
            entrega: "Acesso imediato",
          },
          createdAt: "2026-11-29T10:00:00.000Z",
        },
      ],
      offers: [makeOffer({ id: "o1", firstSeenAt: "2026-11-27T10:00:00.000Z" })],
      products: [
        { id: "p1", title: "Guia A", platform: "hotmart", productKind: "info", countryCode: "BR", price: 47, currency: "BRL", commissionPct: 50, origin: "MANUAL", createdAt: "2026-11-20T00:00:00.000Z", updatedAt: "2026-11-20T00:00:00.000Z" },
        { id: "p2", title: "Guia B", platform: "kiwify", productKind: "info", countryCode: "BR", price: 97, currency: "BRL", commissionPct: 40, origin: "MANUAL", createdAt: "2026-11-22T00:00:00.000Z", updatedAt: "2026-11-22T00:00:00.000Z" },
        { id: "p3", title: "Guide US", platform: "amazon", productKind: "info", countryCode: "US", price: 19, currency: "USD", commissionPct: 10, origin: "MANUAL", createdAt: "2026-11-22T00:00:00.000Z", updatedAt: "2026-11-22T00:00:00.000Z" },
      ],
    });

    expect(report.totals.competitorsTracked).toBe(1);
    expect(report.competitors[0]?.name).toBe("Marca Alfa");
    expect(report.competitors[0]?.provenance).toBe("MANUAL");
    expect(report.topTriggers[0]).toEqual({ label: "prova social", count: 2 });
    expect(report.priceBandsByCurrency).toEqual([
      { currency: "BRL", min: 47, max: 97, count: 2 },
      { currency: "USD", min: 19, max: 19, count: 1 },
    ]);
    expect(report.opportunities.some((o) => o.id === "trigger-differentiation")).toBe(true);
    expect(report.opportunities.some((o) => o.id === "price-spread-BRL")).toBe(true);
  });
});

describe("Fase 6 — Cache inteligente, deduplicação e telemetria de cotas", () => {
  it("deduplica chamadas simultâneas e reutiliza cache dentro do TTL", async () => {
    const cache = new ProviderEfficiencyCache();
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 5));
      return { ok: true };
    };

    const [a, b] = await Promise.all([
      cache.runDeduplicated("youtube:BR", 60_000, loader),
      cache.runDeduplicated("youtube:BR", 60_000, loader),
    ]);
    const c = await cache.runDeduplicated("youtube:BR", 60_000, loader);

    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
    expect(c).toEqual({ ok: true });
    expect(calls).toBe(1);
    const stats = cache.getStats();
    expect(stats.deduped).toBe(1);
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
  });

  it("respeita janela de cadência e bloqueia quando a cota diária está esgotada", () => {
    expect(
      shouldRefreshProvider({
        cadenceMinutes: 60,
        lastOkAt: "2026-11-30T11:30:00.000Z",
        quotaUsedToday: 10,
        dailyQuota: 100,
        now: NOW,
      }).shouldRefresh,
    ).toBe(false);

    expect(
      shouldRefreshProvider({
        cadenceMinutes: 60,
        lastOkAt: "2026-11-30T10:00:00.000Z",
        quotaUsedToday: 100,
        dailyQuota: 100,
        now: NOW,
      }).shouldRefresh,
    ).toBe(false);

    expect(
      shouldRefreshProvider({
        cadenceMinutes: 60,
        lastOkAt: "2026-11-30T10:00:00.000Z",
        quotaUsedToday: 20,
        dailyQuota: 100,
        now: NOW,
      }).shouldRefresh,
    ).toBe(true);
  });

  it("resume eficiência de coletas nas últimas 24h", () => {
    const sources = [
      {
        id: "s1",
        slug: "google_trends_rss",
        name: "Google Trends RSS",
        collector_status: "pronto",
        cadence_minutes: 60,
        last_ok_at: "2026-11-30T11:40:00.000Z",
        quota_used_today: 85,
        daily_quota: 100,
      } as unknown as RadarSource,
    ];
    const collections: RadarCollection[] = [
      { id: "c1", source_id: "s1", started_at: "2026-11-30T11:40:00.000Z", finished_at: "2026-11-30T11:41:00.000Z", status: "sucesso", rows_written: 120, quota_used: 1, error: null, trigger: "cron" },
      { id: "c2", source_id: "s1", started_at: "2026-11-30T10:40:00.000Z", finished_at: "2026-11-30T10:41:00.000Z", status: "erro", rows_written: 0, quota_used: 1, error: "timeout", trigger: "cron" },
    ];

    const summary = summarizeCollectionEfficiency(sources, collections, NOW);
    expect(summary.totalRuns24h).toBe(2);
    expect(summary.totalRows24h).toBe(120);
    expect(summary.overallSuccessRatePct).toBe(50);
    expect(summary.providersNearQuota).toBe(1);
    expect(summary.providersWithinCache).toBe(1);
  });
});