import type { SaturationConfig } from "../meta-ad-library-intelligence";
import type { RadarObservation } from "../ninja-market-radar-offers";
import { normalizeAdCompetition, normalizeSearchVolume, normalizeTrendChange } from "./signal-normalizer";
import { classifyTrend } from "./trend-classifier";
import { MARKET_SOURCES, SOURCE_LABEL, type MarketSource, type SinalMercado } from "./types";

export type EngineOffer = {
  id: string;
  organizationId: string;
  projectId: string;
  offerName: string;
  countryCode: string | null;
  source: string;
  activeDistinctAds: number | null;
  lastSeenAt: string;
};

export type EngineObservation = {
  id: string;
  source: string;
  sourceUrl: string | null;
  observedAt: string;
  adAgeDays: number | null;
  demandValue: number | null;
  demandUnit: string | null;
  evidenceStatus: string;
};

export type CollectedSignal = SinalMercado & {
  rawValue: number | null;
  rawUnit: string | null;
  method: string;
  sourceRef: string;
  sourceUrl: string | null;
};

const SEARCH_UNITS = new Set(["search_volume", "monthly_searches", "buscas_mensais", "searches", "avg_monthly_searches"]);

/** Maps a free-text source name to a known MarketSource; unknown sources are never guessed. */
export function mapSourceName(name: string | null | undefined): MarketSource | null {
  if (!name) return null;
  const exact = name.trim().toLowerCase();
  if ((MARKET_SOURCES as readonly string[]).includes(exact)) return exact as MarketSource;
  const n = exact.replace(/[^a-z]/g, "");
  if (n.includes("adlibrary") || n.includes("metaad")) return "meta_ad_library";
  if (n.includes("searchconsole")) return "search_console";
  if (n.includes("keywordplanner")) return "keyword_planner";
  if (n.includes("youtube")) return "youtube";
  if (n.includes("reddit")) return "reddit";
  if (n.includes("googletrends") || n === "trends") return "google_trends";
  return null;
}

const iso2 = (c: string | null | undefined) => (c && /^[A-Za-z]{2}$/.test(c) ? c.toUpperCase() : null);

/**
 * MarketSignalCollector — turns OBSERVED records already stored by connected flows
 * (e.g. Offer Mining via Meta Ad Library) into normalized, traceable signals.
 * ESTIMADO / DEMONSTRAÇÃO records and unknown sources are ignored.
 */
export function collectSignals(
  offer: EngineOffer,
  observations: EngineObservation[],
  saturation?: Partial<SaturationConfig>,
): CollectedSignal[] {
  const out: CollectedSignal[] = [];
  const country = iso2(offer.countryCode);
  const observed = observations.filter((o) => o.evidenceStatus === "OBSERVADO" && mapSourceName(o.source));

  const offerSource = mapSourceName(offer.source);
  if (offerSource === "meta_ad_library") {
    const competition = normalizeAdCompetition(offer.activeDistinctAds, saturation);
    if (competition) {
      out.push({
        fonte: "meta_ad_library",
        criterio: "concorrencia_anuncio",
        valorNormalizado: competition.value,
        coletadoEm: offer.lastSeenAt,
        paisCodigo: country,
        rawValue: offer.activeDistinctAds,
        rawUnit: "anuncios_ativos_distintos",
        method: competition.method,
        sourceRef: `offer:${offer.id}:active_ads:${offer.lastSeenAt}`,
        sourceUrl: null,
      });
    }
  }

  for (const o of observed) {
    if (!o.demandUnit || !SEARCH_UNITS.has(o.demandUnit.toLowerCase())) continue;
    const volume = normalizeSearchVolume(o.demandValue);
    if (!volume) continue;
    out.push({
      fonte: mapSourceName(o.source)!,
      criterio: "volume_busca",
      valorNormalizado: volume.value,
      coletadoEm: o.observedAt,
      paisCodigo: country,
      rawValue: o.demandValue,
      rawUnit: o.demandUnit,
      method: volume.method,
      sourceRef: `observation:${o.id}`,
      sourceUrl: o.sourceUrl,
    });
  }

  const radarObs: RadarObservation[] = observed.map((o) => ({
    observedAt: o.observedAt,
    evidenceStatus: "OBSERVADO",
    source: o.source,
    ...(o.adAgeDays !== null ? { adAgeDays: Number(o.adAgeDays) } : {}),
    ...(o.demandValue !== null ? { demandValue: Number(o.demandValue) } : {}),
  }));
  const trend = classifyTrend(radarObs);
  const trendNorm = normalizeTrendChange(trend.score);
  const latest = [...observed].sort((a, b) => Date.parse(b.observedAt) - Date.parse(a.observedAt))[0];
  if (trendNorm && latest) {
    out.push({
      fonte: mapSourceName(latest.source)!,
      criterio: "tendencia_crescimento",
      valorNormalizado: trendNorm.value,
      coletadoEm: latest.observedAt,
      paisCodigo: country,
      rawValue: trend.score,
      rawUnit: `variacao_${trend.basis.toLowerCase()}`,
      method: trendNorm.method,
      sourceRef: `trend:${latest.id}`,
      sourceUrl: latest.sourceUrl,
    });
  }
  return out;
}

export type SourceReadiness = { source: MarketSource; label: string; status: "ativa_via_mineracao" | "nao_conectada"; detail: string };

/** Honest connection map: only Meta Ad Library has a real ingestion path today (Offer Mining). */
export function sourceReadiness(): SourceReadiness[] {
  return MARKET_SOURCES.map((source) =>
    source === "meta_ad_library"
      ? { source, label: SOURCE_LABEL[source], status: "ativa_via_mineracao", detail: "Entra quando a Mineração de Ofertas grava ofertas observadas." }
      : { source, label: SOURCE_LABEL[source], status: "nao_conectada", detail: "Não conectada — sem OAuth/credencial verificada, nenhum sinal é criado." },
  );
}
