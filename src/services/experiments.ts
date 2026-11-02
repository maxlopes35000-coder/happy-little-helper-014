/**
 * A/B experiments (pure). A winner is declared only when both variants reach the minimum sample
 * and the difference is statistically significant (two-proportion z-test, 95%). Campaign results are
 * OBSERVED sums of daily_metrics (clicks → conversions); manual results are stamped MANUAL.
 * Nothing here applies the winner anywhere.
 */
import { evaluateExperimentWinner } from "./ninja-growth-engine";

export type Variant = "A" | "B";
export type VariantTotals = { sampleSize: number; conversions: number };
export type ManualResult = { variant: Variant; sample_size: number; conversions: number };
export type MetricRow = { campaign_id: string | null; metric_date: string; clicks: number | null; conversions: number | null };

export function sumManual(rows: ManualResult[]): Record<Variant, VariantTotals> {
  const out: Record<Variant, VariantTotals> = { A: { sampleSize: 0, conversions: 0 }, B: { sampleSize: 0, conversions: 0 } };
  for (const r of rows) {
    if (r.variant !== "A" && r.variant !== "B") continue;
    out[r.variant].sampleSize += Math.max(0, r.sample_size);
    out[r.variant].conversions += Math.max(0, r.conversions);
  }
  return out;
}

/** Sums clicks (sample) and conversions per campaign inside [start, end] (YYYY-MM-DD, inclusive). */
export function sumCampaigns(rows: MetricRow[], campaignA: string, campaignB: string, start: string, end: string | null): Record<Variant, VariantTotals> & { days: number } {
  const out = { A: { sampleSize: 0, conversions: 0 }, B: { sampleSize: 0, conversions: 0 }, days: 0 };
  const dates = new Set<string>();
  for (const r of rows) {
    if (r.metric_date < start || (end && r.metric_date > end)) continue;
    const v: Variant | null = r.campaign_id === campaignA ? "A" : r.campaign_id === campaignB ? "B" : null;
    if (!v) continue;
    out[v].sampleSize += Math.max(0, r.clicks ?? 0);
    out[v].conversions += Math.max(0, r.conversions ?? 0);
    dates.add(r.metric_date);
  }
  out.days = dates.size;
  return out;
}

export type ExperimentVerdict = {
  rateA: number | null;
  rateB: number | null;
  /** Relative lift of B over A; null when A has no conversions or no sample. */
  liftB: number | null;
  winner: Variant | null;
  reason: "amostra_insuficiente" | "sem_variacao_estatistica" | "sem_significancia" | "diferenca_estatisticamente_significativa" | "dados_invalidos";
  /** 0..1 progress of the smaller variant towards the minimum sample. */
  progress: number;
};

export const REASON_LABEL: Record<ExperimentVerdict["reason"], string> = {
  amostra_insuficiente: "Amostra ainda abaixo do mínimo em pelo menos uma variante",
  sem_variacao_estatistica: "Sem variação para comparar (as duas taxas estão iguais a zero ou a 100%)",
  sem_significancia: "A diferença ainda pode ser acaso (menos de 95% de confiança)",
  diferenca_estatisticamente_significativa: "Diferença com 95% de confiança",
  dados_invalidos: "Há mais conversões que amostra — confira os números",
};

export function judge(a: VariantTotals, b: VariantTotals, minSample: number): ExperimentVerdict {
  const rate = (v: VariantTotals) => (v.sampleSize > 0 ? v.conversions / v.sampleSize : null);
  const rateA = rate(a);
  const rateB = rate(b);
  const liftB = rateA && rateB !== null ? (rateB - rateA) / rateA : null;
  const progress = minSample > 0 ? Math.min(1, Math.min(a.sampleSize, b.sampleSize) / minSample) : 0;
  if (a.conversions > a.sampleSize || b.conversions > b.sampleSize) return { rateA, rateB, liftB, winner: null, reason: "dados_invalidos", progress };
  const g = evaluateExperimentWinner(a, b, minSample);
  return { rateA, rateB, liftB, winner: g.winner, reason: g.reason, progress };
}

export type ExperimentInput = { name: string; hypothesis: string; source: "campaigns" | "manual"; variant_a_label: string; variant_b_label: string; campaign_a_id: string | null; campaign_b_id: string | null; min_sample_per_variant: number };

export function validateExperiment(i: ExperimentInput): Partial<Record<keyof ExperimentInput, string>> {
  const e: Partial<Record<keyof ExperimentInput, string>> = {};
  if (!i.name.trim()) e.name = "Dê um nome ao teste.";
  else if (i.name.trim().length > 120) e.name = "Use até 120 caracteres.";
  if (i.hypothesis.trim().length > 500) e.hypothesis = "Use até 500 caracteres.";
  if (!i.variant_a_label.trim() || i.variant_a_label.trim().length > 60) e.variant_a_label = "Nome da variante A (até 60 caracteres).";
  if (!i.variant_b_label.trim() || i.variant_b_label.trim().length > 60) e.variant_b_label = "Nome da variante B (até 60 caracteres).";
  if (!Number.isInteger(i.min_sample_per_variant) || i.min_sample_per_variant < 30 || i.min_sample_per_variant > 1_000_000) e.min_sample_per_variant = "Amostra mínima entre 30 e 1.000.000.";
  if (i.source === "campaigns") {
    if (!i.campaign_a_id || !i.campaign_b_id) e.campaign_a_id = "Escolha as duas campanhas.";
    else if (i.campaign_a_id === i.campaign_b_id) e.campaign_b_id = "Escolha campanhas diferentes.";
  }
  return e;
}

export function validateManualResult(sample: number, conversions: number): string | null {
  if (!Number.isInteger(sample) || sample < 1) return "Amostra precisa ser um número inteiro a partir de 1.";
  if (!Number.isInteger(conversions) || conversions < 0) return "Conversões precisa ser um número inteiro (0 ou mais).";
  if (conversions > sample) return "Conversões não podem passar da amostra.";
  return null;
}
