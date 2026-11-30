import { freshness } from "@/services/radar/sources";

/**
 * Motor de Inteligência Próprio — Cruzamento Multi-Fonte (Etapa 3).
 * Regras epistemológicas inegociáveis:
 * - Volume de busca != vendas
 * - Anúncios ativos != anúncios lucrativos
 * - Visualizações != intenção de compra
 * - Estimativas != resultados observados
 * - Correlação != causalidade
 */
export type RawRadarSignal = {
  id: string;
  sourceSlug: string;
  sourceName: string;
  signalType: string;
  countryCode: string;
  countryName?: string;
  term: string;
  value: number | null;
  unit: string | null;
  trend: string | null;
  collectedAt: string;
  cadenceMinutes: number | null;
  category?: string | null;
};

export type RawSeasonalDate = {
  countryCode: string;
  date: string;
  name: string;
};

export type ObservedFact = {
  sourceSlug: string;
  sourceName: string;
  signalType: string;
  summary: string;
  value: number | null;
  unit: string | null;
  collectedAt: string;
};

export type ConfidenceLevel = "alto" | "moderado" | "baixo";

export type IntelligenceRecommendation = {
  id: string;
  countryCode: string;
  countryName: string;
  oportunidade: string;
  fontesUtilizadas: string[];
  sourceSlugs: string[];
  dadosObservados: ObservedFact[];
  estimativas: string[];
  grauConfianca: {
    score: number;
    nivel: ConfidenceLevel;
    explicacao: string;
  };
  riscos: string[];
  dataAtualizacao: string;
  justificativa: string;
  proximaAcao: string;
};

export type IntelligenceFilters = {
  countryCode?: string;
  minConfidence?: number;
  onlyMultiSource?: boolean;
};

const SIGNAL_WEIGHT: Record<string, number> = {
  busca: 30,
  tendencia: 25,
  video: 20,
  interesse: 15,
  contexto: 10,
};

function formatNum(v: number | null): string {
  if (v == null || !Number.isFinite(v)) return "sem valor numérico";
  return Math.round(v).toLocaleString("pt-BR");
}

function daysUntil(isoDate: string, now: Date): number | null {
  const t = Date.parse(isoDate);
  if (!Number.isFinite(t)) return null;
  return Math.ceil((t - now.getTime()) / 86_400_000);
}

/**
 * Crosses live signals per country, keeping only fresh (non-stale) rows, and builds
 * auditable recommendations with explicit separation of observed facts, estimates, and risks.
 */
export function buildCrossSourceIntelligence(input: {
  signals: readonly RawRadarSignal[];
  dates?: readonly RawSeasonalDate[];
  countryNames?: Record<string, string>;
  now?: Date;
}): IntelligenceRecommendation[] {
  const now = input.now ?? new Date();
  const byCountry = new Map<string, RawRadarSignal[]>();

  for (const s of input.signals) {
    const iso = s.countryCode.trim().toUpperCase();
    if (!iso) continue;
    const f = freshness({ lastCollectedAt: s.collectedAt, cadenceMinutes: s.cadenceMinutes, sourceSlug: s.sourceSlug, now });
    if (f.state === "desatualizado" || f.state === "sem_coleta") continue;
    const list = byCountry.get(iso) ?? [];
    list.push({ ...s, countryCode: iso });
    byCountry.set(iso, list);
  }

  const datesByCountry = new Map<string, RawSeasonalDate[]>();
  for (const d of input.dates ?? []) {
    const iso = d.countryCode.trim().toUpperCase();
    const diff = daysUntil(d.date, now);
    if (diff == null || diff < 0 || diff > 60) continue;
    const list = datesByCountry.get(iso) ?? [];
    list.push(d);
    datesByCountry.set(iso, list);
  }

  const out: IntelligenceRecommendation[] = [];

  for (const [iso, rows] of byCountry.entries()) {
    const bySource = new Map<string, RawRadarSignal[]>();
    for (const r of rows) {
      const list = bySource.get(r.sourceSlug) ?? [];
      list.push(r);
      bySource.set(r.sourceSlug, list);
    }

    const sourceSlugs = [...bySource.keys()];
    if (!sourceSlugs.length) continue;

    const countryName = input.countryNames?.[iso] ?? rows[0]?.countryName ?? iso;
    const upcomingDates = (datesByCountry.get(iso) ?? []).slice(0, 2);

    // Pick top observed representative signal per source (highest numeric value or most recent)
    const observed: ObservedFact[] = [];
    const sourceNames: string[] = [];
    const signalTypes = new Set<string>();
    let latestMs = 0;

    for (const [slug, sRows] of bySource.entries()) {
      const sorted = [...sRows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || Date.parse(b.collectedAt) - Date.parse(a.collectedAt));
      const top = sorted[0];
      if (!top) continue;
      sourceNames.push(top.sourceName);
      signalTypes.add(top.signalType);
      const ms = Date.parse(top.collectedAt);
      if (Number.isFinite(ms) && ms > latestMs) latestMs = ms;
      observed.push({
        sourceSlug: slug,
        sourceName: top.sourceName,
        signalType: top.signalType,
        summary: `${top.term} (${formatNum(top.value)}${top.unit ? ` ${top.unit}` : ""})`,
        value: top.value,
        unit: top.unit,
        collectedAt: top.collectedAt,
      });
    }

    // Confidence: strictly governed by independent source count + signal type diversity.
    // Never reaches "alto" with fewer than 3 independent sources.
    const typeScore = [...signalTypes].reduce((acc, t) => acc + (SIGNAL_WEIGHT[t] ?? 12), 0);
    const diversityBonus = Math.min(35, (sourceSlugs.length - 1) * 14);
    const seasonalBonus = upcomingDates.length ? 8 : 0;
    const rawScore = Math.min(95, Math.round(Math.min(55, typeScore * 0.65) + diversityBonus + seasonalBonus));
    const cappedScore = sourceSlugs.length === 1 ? Math.min(38, rawScore) : sourceSlugs.length === 2 ? Math.min(68, rawScore) : rawScore;
    const nivel: ConfidenceLevel = cappedScore >= 70 && sourceSlugs.length >= 3 ? "alto" : cappedScore >= 45 && sourceSlugs.length >= 2 ? "moderado" : "baixo";

    const hasSearch = bySource.has("google_ads_planejador") || bySource.has("google_trends_rss");
    const hasVideo = bySource.has("youtube_populares");
    const hasContext = bySource.has("banco_mundial");
    const topSearch = bySource.get("google_ads_planejador")?.[0] ?? bySource.get("google_trends_rss")?.[0];

    const oportunidade = topSearch
      ? `${countryName}: convergência em torno de "${topSearch.term}" (${sourceSlugs.length} fonte${sourceSlugs.length > 1 ? "s" : ""} ativa${sourceSlugs.length > 1 ? "s" : ""})`
      : `${countryName}: sinais ativos de atenção e contexto (${sourceSlugs.length} fonte${sourceSlugs.length > 1 ? "s" : ""})`;

    const estimativas: string[] = [
      `[ESTIMADO] Índice de convergência multi-fonte: ${cappedScore}/100 (${sourceSlugs.length} fonte(s) independente(s) fresca(s)).`,
    ];
    if (upcomingDates[0]) {
      const d = daysUntil(upcomingDates[0].date, now);
      estimativas.push(`[ESTIMADO] Janela sazonal próxima: ${upcomingDates[0].name} em ${d} dia(s) (preparo sugerido 30–45 dias antes).`);
    }

    // Epistemic risks — never confuse demand/views/ads with sales/profit/causality
    const riscos: string[] = [];
    if (hasSearch) riscos.push("Volume ou tendência de busca não comprova vendas nem margem real.");
    if (hasVideo) riscos.push("Visualizações em vídeos populares indicam atenção, não intenção de compra.");
    riscos.push("Correlação entre fontes não prova causalidade comercial; valide com teste controlado.");
    if (sourceSlugs.length < 3) riscos.push("Cobertura parcial: faltam sinais de concorrência/anúncios e vendas próprias para alta confiança.");

    const justificativa =
      sourceSlugs.length >= 3
        ? `Cruzamento de ${sourceSlugs.length} fontes oficiais independentes (${sourceNames.join(", ")}) em ${countryName}${hasContext ? ", com contexto macroeconômico do Banco Mundial" : ""}.`
        : `Sinal inicial baseado em ${sourceNames.join(" + ")} em ${countryName}; recomenda-se cruzar com oferta real e concorrência antes de investir.`;

    const proximaAcao = topSearch
      ? `Pesquisar ofertas reais relacionadas a "${topSearch.term}" em ${countryName}, registrar concorrência em modo assistido e montar um plano de teste dentro do Teto de Risco.`
      : `Selecionar ${countryName} no Globo, revisar os termos de maior atenção e cadastrar 1 oferta candidata para análise de margem.`;

    out.push({
      id: `cs-${iso}`,
      countryCode: iso,
      countryName,
      oportunidade,
      fontesUtilizadas: sourceNames,
      sourceSlugs,
      dadosObservados: observed,
      estimativas,
      grauConfianca: {
        score: cappedScore,
        nivel,
        explicacao: `${sourceSlugs.length} fonte(s) oficial(is) fresca(s); ${signalTypes.size} tipo(s) de sinal (${[...signalTypes].join(", ")}).`,
      },
      riscos,
      dataAtualizacao: new Date(latestMs || now.getTime()).toISOString(),
      justificativa,
      proximaAcao,
    });
  }

  return out.sort((a, b) => b.grauConfianca.score - a.grauConfianca.score || a.countryName.localeCompare(b.countryName));
}

export function filterIntelligenceRecommendations(
  items: readonly IntelligenceRecommendation[],
  filters: IntelligenceFilters,
): IntelligenceRecommendation[] {
  return items.filter((item) => {
    if (filters.countryCode && filters.countryCode !== "TODOS" && item.countryCode !== filters.countryCode) return false;
    if (filters.minConfidence != null && item.grauConfianca.score < filters.minConfidence) return false;
    if (filters.onlyMultiSource && item.sourceSlugs.length < 2) return false;
    return true;
  });
}