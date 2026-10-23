export const MARKET_SOURCES = [
  "meta_ad_library",
  "search_console",
  "keyword_planner",
  "youtube",
  "reddit",
  "google_trends",
] as const;
export type MarketSource = (typeof MARKET_SOURCES)[number];

export const MARKET_CRITERIA = [
  "volume_busca",
  "concorrencia_anuncio",
  "engajamento_social",
  "tendencia_crescimento",
  "dor_real_publico",
] as const;
export type MarketCriterion = (typeof MARKET_CRITERIA)[number];

export const SOURCE_LABEL: Record<MarketSource, string> = {
  meta_ad_library: "Meta Ad Library",
  search_console: "Google Search Console",
  keyword_planner: "Google Keyword Planner",
  youtube: "YouTube Data API",
  reddit: "Reddit API",
  google_trends: "Google Trends",
};

export const CRITERION_LABEL: Record<MarketCriterion, string> = {
  volume_busca: "volume de busca",
  concorrencia_anuncio: "concorrência de anúncios",
  engajamento_social: "engajamento social",
  tendencia_crescimento: "tendência de crescimento",
  dor_real_publico: "dor real do público",
};

/** One normalized signal (0-100) with its source and timestamp. Never stored without a trace. */
export interface SinalMercado {
  fonte: MarketSource;
  criterio: MarketCriterion;
  valorNormalizado: number;
  coletadoEm: Date | string;
  paisCodigo?: string | null;
}

export interface PesoCriterio {
  criterio: MarketCriterion;
  peso: number;
}

export interface ResultadoOportunidade {
  ofertaId: string;
  /** null when no criterion has real data — the engine never invents a score. */
  opportunityScore: number | null;
  fontesUsadas: MarketSource[];
  criteriosUsados: MarketCriterion[];
  criteriosFaltando: MarketCriterion[];
  pesosAplicados: Partial<Record<MarketCriterion, number>>;
  calculadoEm: Date;
}

export type TrendLabel = "alta" | "estavel" | "baixa";
