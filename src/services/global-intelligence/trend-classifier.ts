import { calculateOfferTrend, type RadarObservation } from "../ninja-market-radar-offers";
import type { TrendLabel } from "./types";

/** ALTA / ESTÁVEL / BAIXA from observed temporal evidence only (Bloco C3 rule). */
export function classifyTrend(observations: RadarObservation[]): { trend: TrendLabel; score: number | null; basis: string } {
  const observed = observations.filter((o) => o.evidenceStatus === "OBSERVADO");
  const result = calculateOfferTrend(observed);
  const trend: TrendLabel = result.trend === "EM ALTA" ? "alta" : result.trend === "EM BAIXA" ? "baixa" : "estavel";
  return { trend, score: result.score, basis: result.basis };
}
