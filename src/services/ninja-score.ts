export type NinjaScoreInput = {
  revenueCents: number;
  spendCents: number;
  profitCents: number;
  conversions: number;
  impressions: number;
  clicks: number;
  hasData: boolean;
};

export type NinjaScoreFactor = {
  id: "revenue" | "profit" | "roas" | "conversion" | "traffic";
  label: string;
  score: number;
  weight: number;
  evidence: string;
};

export type NinjaScoreResult = {
  status: "insufficient_data" | "ready";
  score: number | null;
  factors: NinjaScoreFactor[];
  explanation: string;
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/** Explainable health score. Uses observed inputs only; no demo or estimated values. */
export function calculateNinjaScore(input: NinjaScoreInput): NinjaScoreResult {
  if (!input.hasData || ![input.revenueCents, input.spendCents, input.profitCents, input.conversions, input.impressions, input.clicks].every(Number.isFinite)) {
    return { status: "insufficient_data", score: null, factors: [], explanation: "Dados insuficientes para calcular o NINJA Score." };
  }

  const roas = input.spendCents > 0 ? input.revenueCents / input.spendCents : null;
  const conversionRate = input.clicks > 0 ? input.conversions / input.clicks : null;
  const ctr = input.impressions > 0 ? input.clicks / input.impressions : null;
  const factors: NinjaScoreFactor[] = [
    { id: "revenue", label: "Receita observada", score: input.revenueCents > 0 ? 100 : 0, weight: 0.15, evidence: `revenueCents=${input.revenueCents}` },
    { id: "profit", label: "Lucro observado", score: input.revenueCents > 0 ? clamp((input.profitCents / input.revenueCents) * 100 + 50) : 0, weight: 0.25, evidence: `profitCents=${input.profitCents}` },
    { id: "roas", label: "ROAS observado", score: roas === null ? 0 : clamp(roas * 50), weight: 0.25, evidence: roas === null ? "spendCents=0" : `roas=${roas.toFixed(2)}x` },
    { id: "conversion", label: "Conversão observada", score: conversionRate === null ? 0 : clamp(conversionRate * 1000), weight: 0.20, evidence: conversionRate === null ? "clicks=0" : `conversionRate=${(conversionRate * 100).toFixed(2)}%` },
    { id: "traffic", label: "CTR observado", score: ctr === null ? 0 : clamp(ctr * 5000), weight: 0.15, evidence: ctr === null ? "impressions=0" : `ctr=${(ctr * 100).toFixed(2)}%` },
  ];

  const score = Math.round(factors.reduce((total, factor) => total + factor.score * factor.weight, 0));
  return { status: "ready", score, factors, explanation: `Score ${score}/100 calculado somente a partir de métricas observadas. Cada fator expõe peso e evidência.` };
}
