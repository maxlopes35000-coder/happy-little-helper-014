import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { GLOBE_CACHE_MS } from "@/lib/global-intelligence-data";
import type { CountryRef, GlobeViewRow, RadarOffer, Trend } from "@/services/radar/globe-points";
import type { RadarSource } from "@/services/radar/sources";

export const radarKeys = {
  sources: ["radar", "sources"] as const,
  countries: ["radar", "countries"] as const,
  globe: ["radar", "globe-points"] as const,
  collections: ["radar", "collections"] as const,
  counters: ["radar", "counters"] as const,
  offers: (projectId?: string) => ["radar", "offers", projectId] as const,
  country: (iso2: string | null) => ["radar", "country", iso2] as const,
};

export function useRadarSources(enabled = true) {
  return useQuery({
    queryKey: radarKeys.sources, enabled, staleTime: 60_000,
    queryFn: async (): Promise<RadarSource[]> => {
      const { data, error } = await supabase.from("radar_sources").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as unknown as RadarSource[];
    },
  });
}

export function useRadarCountries(enabled = true) {
  return useQuery({
    queryKey: radarKeys.countries, enabled, staleTime: 24 * 3_600_000, gcTime: 24 * 3_600_000,
    queryFn: async (): Promise<CountryRef[]> => {
      const { data, error } = await supabase.from("radar_countries").select("iso2,name_pt,lat,lng,languages,continent").order("name_pt");
      if (error) throw error;
      return (data ?? []).map((c) => ({ ...c, iso2: c.iso2.trim() }));
    },
  });
}

/** Globe reads the aggregated view (cache 20 min — invalidated right after a manual collection). */
export function useRadarGlobeRows(enabled = true) {
  return useQuery({
    queryKey: radarKeys.globe, enabled, staleTime: GLOBE_CACHE_MS, refetchOnWindowFocus: false,
    queryFn: async (): Promise<GlobeViewRow[]> => {
      const { data, error } = await supabase.from("radar_globe_points").select("*");
      if (error) throw error;
      return (data ?? []).filter((r) => r.iso2 && r.layer).map((r) => ({
        iso2: String(r.iso2).trim(), name_pt: r.name_pt ?? String(r.iso2), lat: Number(r.lat), lng: Number(r.lng), layer: String(r.layer),
        signals: Number(r.signals ?? 0), last_collected_at: r.last_collected_at, sources: r.sources ?? [], cadence_minutes: r.cadence_minutes,
        trend_up: Number(r.trend_up ?? 0), trend_stable: Number(r.trend_stable ?? 0), trend_down: Number(r.trend_down ?? 0), next_date: r.next_date,
      }));
    },
  });
}

export type RadarCollection = { id: string; source_id: string; started_at: string; finished_at: string | null; status: "rodando" | "sucesso" | "erro" | "parcial"; rows_written: number; quota_used: number; error: string | null; trigger: string };

export function useRadarCollections(enabled = true) {
  return useQuery({
    queryKey: radarKeys.collections, enabled, staleTime: 15_000, refetchInterval: 30_000,
    queryFn: async (): Promise<RadarCollection[]> => {
      const { data, error } = await supabase.from("radar_collections").select("id,source_id,started_at,finished_at,status,rows_written,quota_used,error,trigger").order("started_at", { ascending: false }).limit(60);
      if (error) throw error;
      return (data ?? []) as RadarCollection[];
    },
  });
}

export function useRadarCounters(enabled = true) {
  return useQuery({
    queryKey: radarKeys.counters, enabled, staleTime: 60_000, refetchInterval: 120_000,
    queryFn: async () => {
      const since = new Date(Date.now() - 86_400_000).toISOString();
      const [s, d] = await Promise.all([
        supabase.from("radar_signals").select("id", { count: "exact", head: true }).gte("collected_at", since),
        supabase.from("radar_dates").select("id", { count: "exact", head: true }).gte("collected_at", since),
      ]);
      if (s.error) throw s.error;
      if (d.error) throw d.error;
      return { signals24h: (s.count ?? 0) + (d.count ?? 0) };
    },
  });
}

type ScoreRow = { opportunity_score: number; trend: string; missing_criteria: string[] };

export function useRadarOffers(projectId?: string) {
  return useQuery({
    queryKey: radarKeys.offers(projectId), enabled: Boolean(projectId), staleTime: GLOBE_CACHE_MS,
    queryFn: async (): Promise<RadarOffer[]> => {
      const { data, error } = await supabase.from("market_radar_offers")
        .select("id,offer_name,country_code,offer_type,trend,last_seen_at,opportunity_scores(opportunity_score,trend,missing_criteria)")
        .eq("project_id", projectId!).order("last_seen_at", { ascending: false }).limit(500);
      if (error) throw error;
      return (data ?? []).map((row) => {
        const raw = (row as { opportunity_scores: ScoreRow | ScoreRow[] | null }).opportunity_scores;
        const s = Array.isArray(raw) ? raw[0] ?? null : raw;
        const trend = (s?.trend ?? row.trend) as string;
        return {
          id: row.id, name: row.offer_name, countryCode: row.country_code, offerType: row.offer_type, category: null,
          score: s ? Number(s.opportunity_score) : null, trend: trend === "alta" || trend === "baixa" || trend === "estavel" ? (trend as Trend) : null,
          lastSeenAt: row.last_seen_at, missingCriteria: s?.missing_criteria ?? [],
        };
      });
    },
  });
}

export type CountrySignal = { id: string; signal_type: string; term: string; value: number | null; unit: string | null; window_label: string | null; collected_at: string; confidence: string; methodology: string; source_type: string; source_url: string | null; category: string | null; source_slug: string; source_name: string; cadence_minutes: number | null };
export type CountryDate = { id: string; date: string; name: string; local_name: string | null; kind: string; collected_at: string };

export function useRadarCountryDetail(iso2: string | null) {
  return useQuery({
    queryKey: radarKeys.country(iso2), enabled: Boolean(iso2), staleTime: 5 * 60_000,
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const until = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
      const [sig, dates] = await Promise.all([
        supabase.from("radar_signals").select("id,signal_type,term,value,unit,window_label,collected_at,confidence,methodology,source_type,source_url,category,radar_sources(slug,name,cadence_minutes)")
          .eq("country_code", iso2!).order("collected_at", { ascending: false }).limit(80),
        supabase.from("radar_dates").select("id,date,name,local_name,kind,collected_at").eq("country_code", iso2!).gte("date", today).lte("date", until).order("date").limit(20),
      ]);
      if (sig.error) throw sig.error;
      if (dates.error) throw dates.error;
      const signals: CountrySignal[] = (sig.data ?? []).map((r) => {
        const src = (r as unknown as { radar_sources: { slug: string; name: string; cadence_minutes: number | null } | null }).radar_sources;
        return { ...(r as unknown as CountrySignal), source_slug: src?.slug ?? "", source_name: src?.name ?? "", cadence_minutes: src?.cadence_minutes ?? null };
      });
      return { signals, dates: (dates.data ?? []) as CountryDate[] };
    },
  });
}
