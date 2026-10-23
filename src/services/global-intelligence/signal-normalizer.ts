import { normalizeSaturationConfig, type SaturationConfig } from "../meta-ad-library-intelligence";

export type Normalized = { value: number; method: string };

const round2 = (n: number) => Math.round(n * 100) / 100;
const valid = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** Monthly search volume → 0-100 on a log10 scale (1.000.000 buscas/mês = 100). */
export function normalizeSearchVolume(volume: number | null | undefined): Normalized | null {
  if (!valid(volume) || volume < 0) return null;
  return { value: round2(Math.min(100, (Math.log10(volume + 1) / 6) * 100)), method: "log10_buscas_mensais_ref_1M" };
}

/**
 * Active distinct ads → favorability 0-100 (100 = inside the configured healthy range).
 * Below the range it ramps from 0 (no advertiser validation); above the range it decays
 * with saturation. Uses the same configurable range as the Ad Library saturation index.
 */
export function normalizeAdCompetition(activeDistinctAds: number | null | undefined, config?: Partial<SaturationConfig>): Normalized | null {
  if (!valid(activeDistinctAds) || activeDistinctAds < 0) return null;
  const { healthyMin, healthyMax } = normalizeSaturationConfig(config);
  const method = `faixa_saudavel_${healthyMin}_${healthyMax}`;
  if (activeDistinctAds < healthyMin) return { value: round2((activeDistinctAds / healthyMin) * 100), method };
  if (activeDistinctAds <= healthyMax) return { value: 100, method };
  return { value: round2((healthyMax / activeDistinctAds) * 100), method };
}

/** Social interactions → 0-100 on a log10 scale (100.000 interações = 100). */
export function normalizeEngagement(interactions: number | null | undefined): Normalized | null {
  if (!valid(interactions) || interactions < 0) return null;
  return { value: round2(Math.min(100, (Math.log10(interactions + 1) / 5) * 100)), method: "log10_interacoes_ref_100k" };
}

/** Trend change score (-100..100) → 0-100 where 50 = estável. */
export function normalizeTrendChange(score: number | null | undefined): Normalized | null {
  if (!valid(score)) return null;
  const bounded = Math.max(-100, Math.min(100, score));
  return { value: round2((bounded + 100) / 2), method: "variacao_temporal_-100_100" };
}
