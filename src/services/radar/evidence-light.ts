/** Radar A4 — pure rules: evidence ruler (1–5) and traffic light. ESTIMATED, never a promise. */

export type EvidenceInput = {
  ownSaleObserved: boolean;
  officialRankRising: boolean;
  adsOver30Days: boolean;
  demandGrowing: boolean;
  hasKeywordDemand: boolean;
  hasAds: boolean;
  hasAttentionOrManual: boolean;
};

export function evidenceLevel(e: EvidenceInput): { level: 0 | 1 | 2 | 3 | 4 | 5; rule: string; weak: boolean } {
  const r = (level: 0 | 1 | 2 | 3 | 4 | 5, rule: string) => ({ level, rule, weak: level < 3 });
  if (e.ownSaleObserved) return r(5, "Venda sua observada (checkout ou webhook).");
  if (e.officialRankRising) return r(4, "Ranking oficial de vendas com posição subindo.");
  if (e.adsOver30Days && e.demandGrowing) return r(3, "Anúncios no ar há mais de 30 dias + procura crescendo.");
  if (e.hasKeywordDemand || e.hasAds) return r(2, "Só procura ou só anúncios.");
  if (e.hasAttentionOrManual) return r(1, "Só atenção (vídeo, Wikipédia) ou cadastro manual.");
  return r(0, "Sem evidência registrada.");
}

export type LightCriterion = "procura" | "tendencia" | "concorrencia" | "custo" | "concordancia";
export const LIGHT_WEIGHTS: Record<LightCriterion, number> = { procura: 30, tendencia: 25, concorrencia: 20, custo: 15, concordancia: 10 };

/** Each criterion score is 0..100, or null when missing (never zero-filled). */
export type LightInput = Partial<Record<LightCriterion, number | null>>;

export function trafficLight(input: LightInput) {
  let total = 0, weight = 0, missingWeight = 0;
  const missing: LightCriterion[] = [];
  for (const k of Object.keys(LIGHT_WEIGHTS) as LightCriterion[]) {
    const v = input[k];
    if (v == null || !Number.isFinite(v)) { missing.push(k); missingWeight += LIGHT_WEIGHTS[k]; continue; }
    total += Math.max(0, Math.min(100, v)) * LIGHT_WEIGHTS[k];
    weight += LIGHT_WEIGHTS[k];
  }
  if (missingWeight > 40 || weight === 0) return { color: "cinza" as const, score: null, missing };
  const score = Math.round(total / weight);
  const color = score >= 65 ? ("verde" as const) : score >= 40 ? ("amarelo" as const) : ("vermelho" as const);
  return { color, score, missing };
}

/** Trend criterion: 3-month growth vs same period last year. */
export function trendScore(growthPct: number | null): number | null {
  if (growthPct == null || !Number.isFinite(growthPct)) return null;
  if (growthPct >= 15) return 100;
  if (growthPct > -15) return 50;
  return 0;
}
