import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { aggregateGeoDemand, type GeoDemandPoint } from "@/services/global-intelligence/geo-demand-index";
import type { SeasonalMatch } from "@/services/global-intelligence/seasonality-matcher";

/** Region aggregate cache for the globe (Módulo 134): 15-30 min, default 20, set via VITE_GLOBE_CACHE_MINUTES. */
export const GLOBE_CACHE_MS = (() => {
  const raw = Number(import.meta.env.VITE_GLOBE_CACHE_MINUTES ?? 20);
  const minutes = Number.isFinite(raw) ? Math.max(15, Math.min(30, raw)) : 20;
  return minutes * 60_000;
})();

export function useGeoDemand(projectId?: string) {
  return useQuery({
    queryKey: ["geo-demand-index", projectId],
    enabled: Boolean(projectId),
    staleTime: GLOBE_CACHE_MS,
    gcTime: GLOBE_CACHE_MS * 2,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<GeoDemandPoint[]> => {
      const { data, error } = await supabase
        .from("geo_demand_index")
        .select("country_code,intensity,sources_used,updated_at")
        .eq("project_id", projectId!);
      if (error) throw error;
      return aggregateGeoDemand(data ?? []);
    },
  });
}

export type RadarOfferScore = {
  id: string;
  offerName: string;
  countryCode: string | null;
  offerType: string;
  score: {
    value: number;
    sourcesUsed: string[];
    criteriaUsed: string[];
    missingCriteria: string[];
    trend: "alta" | "estavel" | "baixa";
    seasonal: SeasonalMatch[];
    calculatedAt: string;
  } | null;
};

type ScoreRow = {
  opportunity_score: number; sources_used: string[]; criteria_used: string[]; missing_criteria: string[];
  trend: string; seasonal_matches: unknown; calculated_at: string;
};

export function useOpportunityScores(projectId?: string) {
  return useQuery({
    queryKey: ["opportunity-scores", projectId],
    enabled: Boolean(projectId),
    staleTime: GLOBE_CACHE_MS,
    queryFn: async (): Promise<RadarOfferScore[]> => {
      const { data, error } = await supabase
        .from("market_radar_offers")
        .select("id,offer_name,country_code,offer_type,opportunity_scores(opportunity_score,sources_used,criteria_used,missing_criteria,trend,seasonal_matches,calculated_at)")
        .eq("project_id", projectId!)
        .order("last_seen_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []).map((row) => {
        const raw = (row as { opportunity_scores: ScoreRow | ScoreRow[] | null }).opportunity_scores;
        const s = Array.isArray(raw) ? raw[0] ?? null : raw;
        return {
          id: row.id,
          offerName: row.offer_name,
          countryCode: row.country_code,
          offerType: row.offer_type,
          score: s
            ? {
                value: Number(s.opportunity_score),
                sourcesUsed: s.sources_used,
                criteriaUsed: s.criteria_used,
                missingCriteria: s.missing_criteria,
                trend: (s.trend as "alta" | "estavel" | "baixa") ?? "estavel",
                seasonal: Array.isArray(s.seasonal_matches) ? (s.seasonal_matches as SeasonalMatch[]) : [],
                calculatedAt: s.calculated_at,
              }
            : null,
        };
      }).sort((a, b) => (b.score?.value ?? -1) - (a.score?.value ?? -1));
    },
  });
}
