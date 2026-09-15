import type { NinjaStrategistContext } from "../lib/ninja-strategist-context";
import { assessRecommendationActionability, buildStrategistRecommendations, prioritizeStrategistRecommendations, summarizeRecommendationSafety, type StrategistRecommendation } from "./ninja-strategist-recommendations";

export type StrategistDiagnosis = {
  score: number;
  status: "insufficient_data" | "needs_attention" | "stable";
  summary: string;
  strengths: string[];
  risks: string[];
  missingData: string[];
  confidence: "low" | "medium" | "high";
};

export type StrategistResult = {
  generatedAt: string;
  dataSource: "observed" | "insufficient";
  diagnosis: StrategistDiagnosis;
  recommendations: Array<StrategistRecommendation & { priority: "critical" | "high" | "normal"; actionable: boolean; blockers: string[] }>;
  safety: ReturnType<typeof summarizeRecommendationSafety>;
};

function score(context: NinjaStrategistContext): number {
  if (!context.metrics.length) return 0;
  const clicks = context.metrics.reduce((sum, metric) => sum + metric.clicks, 0);
  const conversions = context.metrics.reduce((sum, metric) => sum + metric.conversions, 0);
  const spend = context.metrics.reduce((sum, metric) => sum + metric.spendCents, 0);
  const impressions = context.metrics.reduce((sum, metric) => sum + metric.impressions, 0);
  const ctr = impressions > 0 ? clicks / impressions : 0;
  const cvr = clicks > 0 ? conversions / clicks : 0;
  let value = 40;
  if (clicks > 0) value += 10;
  if (conversions > 0) value += 20;
  if (cvr >= 0.02) value += 10;
  if (ctr >= 0.01) value += 5;
  if (spend === 0) value -= 5;
  if (context.metricsFreshness === "stale") value -= 20;
  return Math.max(0, Math.min(100, value));
}

function diagnosis(context: NinjaStrategistContext): StrategistDiagnosis {
  if (!context.metrics.length) return {
    score: 0,
    status: "insufficient_data",
    summary: "Não há métricas observadas suficientes para uma avaliação operacional confiável.",
    strengths: [],
    risks: ["Decisões de performance não devem ser tomadas sem dados observados."],
    missingData: ["métricas de campanha", "conversões observadas", "dados de gasto e receita"],
    confidence: "low",
  };
  const clicks = context.metrics.reduce((sum, metric) => sum + metric.clicks, 0);
  const conversions = context.metrics.reduce((sum, metric) => sum + metric.conversions, 0);
  const impressions = context.metrics.reduce((sum, metric) => sum + metric.impressions, 0);
  const currentScore = score(context);
  const strengths: string[] = [];
  const risks: string[] = [];
  const missingData: string[] = [];
  if (clicks > 0) strengths.push("Há tráfego observado para análise.");
  if (conversions > 0) strengths.push("Há conversões observadas no conjunto analisado.");
  if (impressions > 0) strengths.push("Há impressões observadas para leitura de CTR.");
  if (clicks > 0 && conversions === 0) risks.push("Cliques observados ainda não produziram conversões registradas.");
  if (context.metricsFreshness === "stale") risks.push("As métricas estão desatualizadas para decisões de escala.");
  if (impressions === 0) missingData.push("impressões");
  if (clicks === 0) missingData.push("cliques");
  if (conversions === 0) missingData.push("conversões");
  return {
    score: currentScore,
    status: currentScore < 45 ? "needs_attention" : "stable",
    summary: currentScore < 45 ? "Os sinais observados indicam pontos de atenção antes de escalar investimento." : "Os sinais observados permitem uma leitura inicial estável baseada nos dados disponíveis.",
    strengths,
    risks,
    missingData,
    confidence: context.metricsFreshness === "fresh" && conversions > 0 ? "high" : "medium",
  };
}

export function runStrategist(context: NinjaStrategistContext): StrategistResult {
  const base = buildStrategistRecommendations(context);
  const prioritized = prioritizeStrategistRecommendations(base);
  return {
    generatedAt: new Date().toISOString(),
    dataSource: context.dataStatus === "observed" ? "observed" : "insufficient",
    diagnosis: diagnosis(context),
    recommendations: prioritized.map((item) => ({ ...item, ...assessRecommendationActionability(item) })),
    safety: summarizeRecommendationSafety(base),
  };
}
