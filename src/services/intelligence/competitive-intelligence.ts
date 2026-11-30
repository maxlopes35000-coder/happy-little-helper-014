/**
 * Fase 5 — Camada de Inteligência Competitiva (pure, read-only over real records).
 * Aggregates observable Ad Library references, Radar offers and Radar products
 * to surface recurring creatives, commercial triggers, price bands (never converting currencies),
 * recent market entrants and positioning opportunities — zero scraping, zero fabricated metrics.
 */
import { DEFAULT_SATURATION_RANGE, type ModelingStructure } from "@/services/ad-library-reference";
import type { RadarOffer } from "@/services/radar/globe-points";

export type CompetitiveAdItem = {
  id: string;
  source: string;
  libraryId: string | null;
  libraryUrl: string | null;
  pageName: string | null;
  mediaType: string | null;
  platforms: string[];
  structure: ModelingStructure | null;
  createdAt: string;
};

export type CompetitiveProductItem = {
  id: string;
  title: string;
  platform: string;
  productKind: string;
  countryCode: string;
  price: number | null;
  currency: string | null;
  commissionPct: number | null;
  origin: string;
  createdAt: string;
  updatedAt: string;
};

export type CurrencyPriceBand = {
  currency: string;
  min: number;
  max: number;
  count: number;
};

export type CompetitorProfile = {
  name: string;
  adCount: number;
  recentAds14d: number;
  saturationSignal: "baixa" | "saudavel" | "alta";
  platforms: string[];
  recurringFormats: Array<{ label: string; count: number }>;
  commercialArguments: Array<{ label: string; count: number }>;
  offerStructures: string[];
  provenance: "OBSERVADO" | "MANUAL";
  latestSeenAt: string;
};

export type PositioningOpportunity = {
  id: string;
  title: string;
  basis: string;
  badge: "ESTIMADO" | "OBSERVADO" | "MANUAL";
  risks: string[];
  nextAction: string;
};

export type CompetitiveIntelligenceReport = {
  generatedAt: string;
  totals: {
    adReferences: number;
    competitorsTracked: number;
    recentOffers14d: number;
    productsTracked: number;
  };
  competitors: CompetitorProfile[];
  topTriggers: Array<{ label: string; count: number }>;
  topFormats: Array<{ label: string; count: number }>;
  priceBandsByCurrency: CurrencyPriceBand[];
  opportunities: PositioningOpportunity[];
  coverageNotes: string[];
};

const DAY_MS = 86_400_000;

function topEntries(map: Map<string, number>, limit = 6): Array<{ label: string; count: number }> {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

export function buildCompetitiveIntelligence(input: {
  ads: CompetitiveAdItem[];
  offers: RadarOffer[];
  products: CompetitiveProductItem[];
  now?: Date;
}): CompetitiveIntelligenceReport {
  const now = input.now ?? new Date();
  const cutoff14d = now.getTime() - 14 * DAY_MS;

  const byCompetitor = new Map<string, CompetitiveAdItem[]>();
  const globalTriggers = new Map<string, number>();
  const globalFormats = new Map<string, number>();

  for (const ad of input.ads) {
    const key = ad.pageName?.trim() || (ad.libraryId ? `Anunciante #${ad.libraryId}` : "Referência sem página");
    const arr = byCompetitor.get(key) ?? [];
    arr.push(ad);
    byCompetitor.set(key, arr);

    if (ad.structure) {
      for (const g of ad.structure.gatilhos) {
        const clean = g.trim();
        if (clean) globalTriggers.set(clean, (globalTriggers.get(clean) ?? 0) + 1);
      }
      const fmt = ad.structure.formatoCriativo.trim();
      if (fmt) globalFormats.set(fmt, (globalFormats.get(fmt) ?? 0) + 1);
    }
  }

  const competitors: CompetitorProfile[] = [];
  for (const [name, items] of byCompetitor.entries()) {
    const platforms = new Set<string>();
    const formats = new Map<string, number>();
    const triggers = new Map<string, number>();
    const structures = new Set<string>();
    let recentAds14d = 0;
    let hasObserved = false;
    let latestMs = 0;

    for (const item of items) {
      const ms = Date.parse(item.createdAt);
      if (Number.isFinite(ms)) {
        if (ms >= cutoff14d) recentAds14d += 1;
        if (ms > latestMs) latestMs = ms;
      }
      if (item.source !== "manual_import") hasObserved = true;
      for (const p of item.platforms) if (p.trim()) platforms.add(p.trim());
      if (item.mediaType?.trim()) formats.set(item.mediaType.trim(), (formats.get(item.mediaType.trim()) ?? 0) + 1);
      if (item.structure) {
        if (item.structure.formatoCriativo.trim()) {
          formats.set(item.structure.formatoCriativo.trim(), (formats.get(item.structure.formatoCriativo.trim()) ?? 0) + 1);
        }
        for (const g of item.structure.gatilhos) {
          if (g.trim()) triggers.set(g.trim(), (triggers.get(g.trim()) ?? 0) + 1);
        }
        if (item.structure.estruturaOferta.trim()) structures.add(item.structure.estruturaOferta.trim());
      }
    }

    const adCount = items.length;
    const saturationSignal: CompetitorProfile["saturationSignal"] =
      adCount >= DEFAULT_SATURATION_RANGE.healthyMax
        ? "alta"
        : adCount >= DEFAULT_SATURATION_RANGE.healthyMin
          ? "saudavel"
          : "baixa";

    competitors.push({
      name,
      adCount,
      recentAds14d,
      saturationSignal,
      platforms: [...platforms].sort(),
      recurringFormats: topEntries(formats, 4),
      commercialArguments: topEntries(triggers, 5),
      offerStructures: [...structures].slice(0, 3),
      provenance: hasObserved ? "OBSERVADO" : "MANUAL",
      latestSeenAt: latestMs > 0 ? new Date(latestMs).toISOString() : now.toISOString(),
    });
  }

  competitors.sort((a, b) => b.adCount - a.adCount || a.name.localeCompare(b.name));

  const recentOffers14d = input.offers.filter((o) => {
    const ms = o.firstSeenAt ? Date.parse(o.firstSeenAt) : Number.NaN;
    return Number.isFinite(ms) && ms >= cutoff14d;
  }).length;

  // Group product prices strictly per currency — never convert currencies automatically.
  const priceBuckets = new Map<string, number[]>();
  for (const p of input.products) {
    if (p.price === null || !Number.isFinite(p.price) || p.price <= 0) continue;
    const cur = (p.currency ?? "").trim().toUpperCase();
    if (!cur) continue;
    const list = priceBuckets.get(cur) ?? [];
    list.push(p.price);
    priceBuckets.set(cur, list);
  }
  const priceBandsByCurrency: CurrencyPriceBand[] = [...priceBuckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([currency, values]) => ({
      currency,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length,
    }));

  const topTriggers = topEntries(globalTriggers, 6);
  const topFormats = topEntries(globalFormats, 5);
  const opportunities: PositioningOpportunity[] = [];

  if (topTriggers[0] && input.ads.length >= 2) {
    opportunities.push({
      id: "trigger-differentiation",
      title: `Diferenciar do argumento dominante "${topTriggers[0].label}"`,
      basis: `Aparece em ${topTriggers[0].count} de ${input.ads.length} referência(s) analisadas no projeto.`,
      badge: "ESTIMADO",
      risks: [
        "Amostra limitada às referências salvas no projeto; não representa todo o leilão de anúncios.",
        "Anúncios ativos ou recorrentes não garantem rentabilidade do concorrente.",
      ],
      nextAction: "Testar um ângulo complementar na sua oferta e página de vendas antes de escalar verba.",
    });
  }

  if (recentOffers14d > 0) {
    opportunities.push({
      id: "recent-entrants",
      title: `${recentOffers14d} nova(s) oferta(s) no Radar nos últimos 14 dias`,
      basis: "Ofertas registradas recentemente no projeto com data de entrada verificável.",
      badge: "OBSERVADO",
      risks: ["Entrada recente ainda pode estar sem histórico temporal suficiente para confirmar tração."],
      nextAction: "Comparar faixa de preço e estrutura de entrega na aba Ofertas antes de criar plano de teste.",
    });
  }

  for (const band of priceBandsByCurrency) {
    if (band.count >= 2 && band.max > band.min) {
      opportunities.push({
        id: `price-spread-${band.currency}`,
        title: `Amplitude de preço observada em ${band.currency} (${band.min.toFixed(2)} a ${band.max.toFixed(2)})`,
        basis: `${band.count} produto(s) registrados na mesma moeda (${band.currency}), sem conversão cambial.`,
        badge: "MANUAL",
        risks: ["Preços cadastrados manualmente podem estar desatualizados até nova verificação."],
        nextAction: "Validar margem líquida no simulador de viabilidade antes de posicionar seu ticket.",
      });
    }
  }

  const coverageNotes = [
    "Anúncios analisados vêm apenas de referências salvas em Biblioteca de Anúncios (links públicos + leitura estrutural NINJA, sem cópia de texto de terceiros).",
    "Busca automática na Meta Ad Library API aguarda aprovação externa; sem raspagem de páginas de terceiros.",
    "Mudanças automáticas de páginas externas de concorrentes não são monitoradas por scraping — registre alterações manualmente ou via API oficial quando disponível.",
  ];

  return {
    generatedAt: now.toISOString(),
    totals: {
      adReferences: input.ads.length,
      competitorsTracked: competitors.length,
      recentOffers14d,
      productsTracked: input.products.length,
    },
    competitors,
    topTriggers,
    topFormats,
    priceBandsByCurrency,
    opportunities,
    coverageNotes,
  };
}