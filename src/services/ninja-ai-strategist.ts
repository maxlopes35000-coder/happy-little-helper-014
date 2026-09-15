import type { NinjaDataDisclosure } from "../lib/domain-contracts";
import type { CampaignMetricSnapshot } from "./campaign-data-provider";

export type StrategistInput = { snapshots: CampaignMetricSnapshot[]; disclosure?: NinjaDataDisclosure | null };
export type StrategistInsight = { kind: "diagnosis" | "opportunity" | "risk" | "recommendation"; message: string; evidence: string[] };
export type StrategistResult = { status: "insufficient_data" | "ready"; insights: StrategistInsight[]; disclosure: NinjaDataDisclosure };

const defaultDisclosure: NinjaDataDisclosure = { kind: "OBSERVED DATA", source: "NINJA PROMAX strategist input", timestamp: new Date(0).toISOString() };

/** Stage 5 foundation: deterministic, explainable intelligence over observed campaign data only. */
export function runNinjaStrategist(input: StrategistInput): StrategistResult {
  const disclosure = input.disclosure ?? defaultDisclosure;
  const snapshots = input.snapshots.filter((s) => [s.spendCents, s.impressions, s.clicks, s.conversions].every((v) => Number.isFinite(v) && v >= 0));
  if (snapshots.length === 0) return { status: "insufficient_data", insights: [], disclosure };

  const totals = snapshots.reduce((a, s) => ({
    spendCents: a.spendCents + s.spendCents,
    impressions: a.impressions + s.impressions,
    clicks: a.clicks + s.clicks,
    conversions: a.conversions + s.conversions,
    revenueCents: a.revenueCents + (s.revenueCents ?? 0),
  }), { spendCents: 0, impressions: 0, clicks: 0, conversions: 0, revenueCents: 0 });

  const ctr = totals.impressions > 0 ? totals.clicks / totals.impressions : null;
  const cvr = totals.clicks > 0 ? totals.conversions / totals.clicks : null;
  const roas = totals.spendCents > 0 ? totals.revenueCents / totals.spendCents : null;
  const insights: StrategistInsight[] = [];

  if (ctr === null) insights.push({ kind: "diagnosis", message: "Dados insuficientes para calcular CTR.", evidence: ["impressions=0"] });
  if (cvr === null) insights.push({ kind: "diagnosis", message: "Dados insuficientes para calcular taxa de conversão.", evidence: ["clicks=0"] });
  if (roas === null) insights.push({ kind: "diagnosis", message: "Dados insuficientes para calcular ROAS.", evidence: ["spend=0"] });
  if (ctr !== null && ctr < 0.01) insights.push({ kind: "risk", message: "CTR observado abaixo de 1% no conjunto analisado.", evidence: [`ctr=${(ctr * 100).toFixed(2)}%`] });
  if (roas !== null && roas >= 1) insights.push({ kind: "opportunity", message: "Há receita observada suficiente para calcular ROAS igual ou superior a 1x.", evidence: [`roas=${roas.toFixed(2)}x`, `revenueCents=${totals.revenueCents}`, `spendCents=${totals.spendCents}`] });
  if (cvr !== null && cvr === 0) insights.push({ kind: "risk", message: "Nenhuma conversão foi observada entre os cliques analisados.", evidence: [`clicks=${totals.clicks}`, `conversions=${totals.conversions}`] });
  if (insights.length === 0) insights.push({ kind: "recommendation", message: "Continuar monitorando os dados observados antes de executar uma ação automática.", evidence: [`snapshots=${snapshots.length}`] });
  return { status: "ready", insights, disclosure };
}
