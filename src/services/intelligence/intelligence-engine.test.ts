import { describe, expect, it } from "vitest";
import {
  UNIVERSAL_PROVIDER_REGISTRY,
  classifyProviderStatus,
  summarizeProviderAudit,
} from "./provider-architecture";
import {
  buildCrossSourceIntelligence,
  filterIntelligenceRecommendations,
  type RawRadarSignal,
} from "./cross-source-engine";
import type { RadarSource } from "@/services/radar/sources";

const NOW = new Date("2026-11-30T03:30:00.000Z");

function mockSource(overrides: Partial<RadarSource>): RadarSource {
  return {
    id: "src-1",
    slug: "google_trends_rss",
    name: "Google Trends — Em alta agora",
    kind: "api_oficial",
    delivers: "Buscas em alta",
    coverage: "20 países",
    doc_url: null,
    site_url: null,
    doc_confirmed: true,
    cadence_minutes: 120,
    daily_quota: null,
    quota_unit: null,
    credential_env: [],
    collector_status: "pronto",
    state: "conectada",
    last_ok_at: "2026-11-30T02:20:00.000Z",
    last_error: null,
    next_run_at: null,
    quota_day: null,
    quota_used_today: 0,
    sort_order: 1,
    ...overrides,
  };
}

describe("Arquitetura Universal de Provedores (Etapas 1–2)", () => {
  it("só marca conectada_funcionando quando há coleta real fresca e linhas observadas", () => {
    const spec = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "google_trends_rss")!;
    const ok = classifyProviderStatus({ spec, liveSource: mockSource({}), rowsObserved: 10526, now: NOW });
    expect(ok.status).toBe("conectada_funcionando");
    expect(ok.syncState).toBe("sincronizada");

    const noRows = classifyProviderStatus({ spec, liveSource: mockSource({}), rowsObserved: 0, now: NOW });
    expect(noRows.status).not.toBe("conectada_funcionando");
  });

  it("rebaixa fonte desatualizada para parcialmente_funcional", () => {
    const spec = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "google_trends_rss")!;
    const stale = classifyProviderStatus({
      spec,
      liveSource: mockSource({ last_ok_at: "2026-11-29T00:00:00.000Z", cadence_minutes: 120 }),
      rowsObserved: 100,
      now: NOW,
    });
    expect(stale.status).toBe("parcialmente_funcional");
    expect(stale.syncState).toBe("desatualizada");
  });

  it("classifica conector vinculado sem dados como configurada_sem_dados", () => {
    const spec = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "search_console")!;
    const rec = classifyProviderStatus({ spec, connectorLinked: true, rowsObserved: 0, now: NOW });
    expect(rec.status).toBe("configurada_sem_dados");
  });

  it("classifica fontes de aprovação externa e sem API comercial corretamente", () => {
    const amazon = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "amazon_afiliados")!;
    const tiktok = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "tiktok_creative_center")!;
    const ml = UNIVERSAL_PROVIDER_REGISTRY.find((p) => p.id === "ml_tendencias")!;
    const records = [
      classifyProviderStatus({ spec: amazon, now: NOW }),
      classifyProviderStatus({ spec: tiktok, now: NOW }),
      classifyProviderStatus({ spec: ml, now: NOW }),
    ];
    expect(records[0]?.status).toBe("dependente_aprovacao");
    expect(records[1]?.status).toBe("indisponivel_descontinuada");
    expect(records[2]?.status).toBe("sem_credenciais");
    const summary = summarizeProviderAudit(records);
    expect(summary.total).toBe(3);
    expect(summary.counts.dependente_aprovacao).toBe(1);
  });
});

describe("Motor de Inteligência Próprio Multi-Fonte (Etapa 3)", () => {
  const baseSignals: RawRadarSignal[] = [
    {
      id: "1",
      sourceSlug: "google_ads_planejador",
      sourceName: "Google Ads — Planejador",
      signalType: "busca",
      countryCode: "BR",
      term: "air fryer",
      value: 246000,
      unit: "buscas/mês",
      trend: "alta",
      collectedAt: "2026-11-30T00:20:00.000Z",
      cadenceMinutes: 10080,
    },
    {
      id: "2",
      sourceSlug: "google_trends_rss",
      sourceName: "Google Trends",
      signalType: "tendencia",
      countryCode: "BR",
      term: "air fryer",
      value: 50000,
      unit: "buscas mínimas",
      trend: "alta",
      collectedAt: "2026-11-30T02:20:00.000Z",
      cadenceMinutes: 120,
    },
    {
      id: "3",
      sourceSlug: "youtube_populares",
      sourceName: "YouTube Data API v3",
      signalType: "video",
      countryCode: "BR",
      term: "Review Air Fryer 2026",
      value: 185000,
      unit: "visualizações",
      trend: null,
      collectedAt: "2026-11-30T03:20:00.000Z",
      cadenceMinutes: 120,
    },
    {
      id: "4",
      sourceSlug: "youtube_populares",
      sourceName: "YouTube Data API v3",
      signalType: "video",
      countryCode: "US",
      term: "Winter Gadgets",
      value: 90000,
      unit: "visualizações",
      trend: null,
      collectedAt: "2026-11-30T03:20:00.000Z",
      cadenceMinutes: 120,
    },
  ];

  it("retorna lista vazia quando não há sinais frescos (nunca inventa recomendações)", () => {
    const staleOnly: RawRadarSignal[] = [
      { ...baseSignals[1]!, collectedAt: "2026-11-20T00:00:00.000Z", cadenceMinutes: 120 },
    ];
    expect(buildCrossSourceIntelligence({ signals: [], now: NOW })).toEqual([]);
    expect(buildCrossSourceIntelligence({ signals: staleOnly, now: NOW })).toEqual([]);
  });

  it("combina múltiplas fontes, gera confiança maior que fonte única e preserva alertas epistemológicos", () => {
    const recs = buildCrossSourceIntelligence({
      signals: baseSignals,
      dates: [{ countryCode: "BR", date: "2026-12-25", name: "Natal" }],
      countryNames: { BR: "Brasil", US: "Estados Unidos" },
      now: NOW,
    });
    expect(recs).toHaveLength(2);
    const br = recs[0]!;
    const us = recs[1]!;
    expect(br.countryCode).toBe("BR");
    expect(br.sourceSlugs).toHaveLength(3);
    expect(br.grauConfianca.score).toBeGreaterThan(us.grauConfianca.score);
    expect(us.grauConfianca.nivel).toBe("baixo");
    expect(br.dadosObservados).toHaveLength(3);
    expect(br.estimativas.some((e) => e.includes("ESTIMADO"))).toBe(true);
    expect(br.riscos.some((r) => r.includes("não comprova vendas"))).toBe(true);
    expect(br.riscos.some((r) => r.includes("não intenção de compra"))).toBe(true);
    expect(br.riscos.some((r) => r.includes("causalidade"))).toBe(true);
    expect(br.proximaAcao.length).toBeGreaterThan(10);
  });

  it("filtra por país, confiança mínima e convergência multi-fonte", () => {
    const recs = buildCrossSourceIntelligence({
      signals: baseSignals,
      countryNames: { BR: "Brasil", US: "Estados Unidos" },
      now: NOW,
    });
    expect(filterIntelligenceRecommendations(recs, { onlyMultiSource: true })).toHaveLength(1);
    expect(filterIntelligenceRecommendations(recs, { countryCode: "US" })[0]?.countryCode).toBe("US");
    expect(filterIntelligenceRecommendations(recs, { minConfidence: 60 })).toHaveLength(1);
  });
});