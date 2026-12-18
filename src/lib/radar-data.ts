import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { withSessionRetry } from "@/lib/session-retry";
import { GLOBE_CACHE_MS } from "@/lib/global-intelligence-data";
import type { CountryRef, GlobeViewRow, RadarOffer, Trend } from "@/services/radar/globe-points";
import type { RadarSource } from "@/services/radar/sources";
import { trendFromDb } from "@/services/radar/offer-import";
import type { CompareSignal } from "@/services/radar/country-compare";
import type { RadarDateItem } from "@/services/radar/date-suggestions";
import type { RiskCeiling } from "@/services/radar/test-plan";

export const radarKeys = {
  sources: ["radar", "sources"] as const,
  countries: ["radar", "countries"] as const,
  globe: ["radar", "globe-points"] as const,
  collections: ["radar", "collections"] as const,
  counters: ["radar", "counters"] as const,
  offers: (projectId?: string) => ["radar", "offers", projectId] as const,
  country: (iso2: string | null) => ["radar", "country", iso2] as const,
  ceiling: (projectId?: string) => ["radar", "risk-ceiling", projectId] as const,
  plans: (projectId?: string) => ["radar", "test-plans", projectId] as const,
  customDates: (projectId?: string) => ["radar", "custom-dates", projectId] as const,
  dates: (iso2: string) => ["radar", "dates", iso2] as const,
  compare: (isos: string[]) => ["radar", "compare", ...isos] as const,
  attention: ["radar", "attention"] as const,
  crossSource: ["radar", "cross-source-intelligence"] as const,
};

export function useRadarSources(enabled = true) {
  return useQuery({
    queryKey: radarKeys.sources, enabled, staleTime: 60_000,
    queryFn: withSessionRetry(async (): Promise<RadarSource[]> => {
      const { data, error } = await supabase.from("radar_sources").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as unknown as RadarSource[];
    }),
  });
}

export function useRadarCountries(enabled = true) {
  return useQuery({
    queryKey: radarKeys.countries, enabled, staleTime: 24 * 3_600_000, gcTime: 24 * 3_600_000,
    queryFn: withSessionRetry(async (): Promise<CountryRef[]> => {
      const { data, error } = await supabase.from("radar_countries").select("iso2,name_pt,lat,lng,languages,continent,iso_num").order("name_pt");
      if (error) throw error;
      return (data ?? []).map((c) => ({ ...c, iso2: c.iso2.trim() }));
    }),
  });
}

/** Globe reads the aggregated view (cache 20 min — invalidated right after a manual collection). */
export function useRadarGlobeRows(enabled = true) {
  return useQuery({
    queryKey: radarKeys.globe, enabled, staleTime: GLOBE_CACHE_MS, refetchOnWindowFocus: false,
    queryFn: withSessionRetry(async (): Promise<GlobeViewRow[]> => {
      const { data, error } = await supabase.from("radar_globe_points").select("*");
      if (error) throw error;
      return (data ?? []).filter((r) => r.iso2 && r.layer).map((r) => ({
        iso2: String(r.iso2).trim(), name_pt: r.name_pt ?? String(r.iso2), lat: Number(r.lat), lng: Number(r.lng), layer: String(r.layer),
        signals: Number(r.signals ?? 0), last_collected_at: r.last_collected_at, sources: r.sources ?? [], cadence_minutes: r.cadence_minutes,
        trend_up: Number(r.trend_up ?? 0), trend_stable: Number(r.trend_stable ?? 0), trend_down: Number(r.trend_down ?? 0), next_date: r.next_date,
      }));
    }),
  });
}

export type RadarCollection = { id: string; source_id: string; started_at: string; finished_at: string | null; status: "rodando" | "sucesso" | "erro" | "parcial"; rows_written: number; quota_used: number; error: string | null; trigger: string };

export function useRadarCollections(enabled = true) {
  return useQuery({
    queryKey: radarKeys.collections, enabled, staleTime: 15_000, refetchInterval: 30_000,
    queryFn: withSessionRetry(async (): Promise<RadarCollection[]> => {
      const { data, error } = await supabase.from("radar_collections").select("id,source_id,started_at,finished_at,status,rows_written,quota_used,error,trigger").order("started_at", { ascending: false }).limit(60);
      if (error) throw error;
      return (data ?? []) as RadarCollection[];
    }),
  });
}

export function useRadarCounters(enabled = true) {
  return useQuery({
    queryKey: radarKeys.counters, enabled, staleTime: 60_000, refetchInterval: 120_000,
    queryFn: withSessionRetry(async () => {
      const since = new Date(Date.now() - 86_400_000).toISOString();
      const [s, d] = await Promise.all([
        supabase.from("radar_signals").select("id", { count: "exact", head: true }).gte("collected_at", since),
        supabase.from("radar_dates").select("id", { count: "exact", head: true }).gte("collected_at", since),
      ]);
      if (s.error) throw s.error;
      if (d.error) throw d.error;
      return { signals24h: (s.count ?? 0) + (d.count ?? 0) };
    }),
  });
}

type ScoreRow = { opportunity_score: number; trend: string; missing_criteria: string[] };

export function useRadarOffers(projectId?: string) {
  return useQuery({
    queryKey: radarKeys.offers(projectId), enabled: Boolean(projectId), staleTime: GLOBE_CACHE_MS,
    queryFn: withSessionRetry(async (): Promise<RadarOffer[]> => {
      const { data, error } = await supabase.from("market_radar_offers")
        .select("id,offer_name,country_code,offer_type,trend,last_seen_at,first_seen_at,trend_basis,category,entry_mode,source,source_url,saved_product_id,structured_analysis,opportunity_scores(opportunity_score,trend,missing_criteria)")
        .eq("project_id", projectId!).order("last_seen_at", { ascending: false }).limit(500);
      if (error) throw error;
      return (data ?? []).map((row) => {
        const raw = (row as { opportunity_scores: ScoreRow | ScoreRow[] | null }).opportunity_scores;
        const s = Array.isArray(raw) ? raw[0] ?? null : raw;
        const analysis = row.structured_analysis && typeof row.structured_analysis === "object" && !Array.isArray(row.structured_analysis)
          ? row.structured_analysis as Record<string, unknown> : null;
        const observedPrice = typeof analysis?.price === "number" && Number.isFinite(analysis.price) ? analysis.price : null;
        const observedCurrency = typeof analysis?.currency === "string" ? analysis.currency : null;
        const scored = s?.trend;
        const trend: Trend | null = scored === "alta" || scored === "baixa" || scored === "estavel" ? scored : row.trend_basis === "SEM_BASE_TEMPORAL" ? null : trendFromDb(row.trend);
        return {
          id: row.id, name: row.offer_name, countryCode: row.country_code, offerType: row.offer_type, category: row.category ?? null,
          score: s ? Number(s.opportunity_score) : null, trend,
          lastSeenAt: row.last_seen_at, missingCriteria: s?.missing_criteria ?? [],
          entryMode: (row.entry_mode as RadarOffer["entryMode"]) ?? "coletado", firstSeenAt: row.first_seen_at, source: row.source,
          sourceUrl: row.source_url, savedProductId: row.saved_product_id, observedPrice, observedCurrency,
        };
      });
    }),
  });
}

export type CountrySignal = { id: string; signal_type: string; term: string; value: number | null; unit: string | null; window_label: string | null; collected_at: string; confidence: string; methodology: string; source_type: string; source_url: string | null; category: string | null; source_slug: string; source_name: string; cadence_minutes: number | null };
export type CountryDate = { id: string; date: string; name: string; local_name: string | null; kind: string; collected_at: string };

export function useRadarCountryDetail(iso2: string | null) {
  return useQuery({
    queryKey: radarKeys.country(iso2), enabled: Boolean(iso2), staleTime: 5 * 60_000,
    queryFn: withSessionRetry(async () => {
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
    }),
  });
}


export function useRiskCeiling(projectId?: string) {
  return useQuery({
    queryKey: radarKeys.ceiling(projectId), enabled: Boolean(projectId), staleTime: 60_000,
    queryFn: withSessionRetry(async (): Promise<(RiskCeiling & { updatedAt: string; dailyCapCents: number | null; weeklyCapCents: number | null; monthlyCapCents: number | null }) | null> => {
      const { data, error } = await supabase.from("radar_risk_ceilings").select("max_test_cost_cents,currency,updated_at,daily_cap_cents,weekly_cap_cents,monthly_cap_cents").eq("project_id", projectId!).maybeSingle();
      if (error) throw error;
      return data ? { maxTestCostCents: data.max_test_cost_cents, currency: data.currency, updatedAt: data.updated_at, dailyCapCents: data.daily_cap_cents, weeklyCapCents: data.weekly_cap_cents, monthlyCapCents: data.monthly_cap_cents } : null;
    }),
  });
}

export type TestPlanRow = {
  id: string; offer_id: string; max_cost_cents: number; currency: string; risk_ceiling_cents: number; duration_days: number; hypothesis: string; stop_rule: string; status: string; created_at: string;
  evidence_level: number | null; target_metric: string | null; cooling_started_at: string | null; started_at: string | null; ended_at: string | null;
  result: string | null; learning: string | null; outcome: string | null; spent_cents: number | null; revenue_cents: number | null; escalation_justification: string | null;
};

export function useTestPlans(projectId?: string) {
  return useQuery({
    queryKey: radarKeys.plans(projectId), enabled: Boolean(projectId), staleTime: 30_000,
    queryFn: withSessionRetry(async (): Promise<TestPlanRow[]> => {
      const { data, error } = await supabase.from("radar_test_plans").select("id,offer_id,max_cost_cents,currency,risk_ceiling_cents,duration_days,hypothesis,stop_rule,status,created_at,evidence_level,target_metric,cooling_started_at,started_at,ended_at,result,learning,outcome,spent_cents,revenue_cents,escalation_justification").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data ?? [];
    }),
  });
}

export function useCustomDates(projectId?: string) {
  return useQuery({
    queryKey: radarKeys.customDates(projectId), enabled: Boolean(projectId), staleTime: 60_000,
    queryFn: withSessionRetry(async (): Promise<RadarDateItem[]> => {
      const { data, error } = await supabase.from("radar_custom_dates").select("id,date,name,country_code").eq("project_id", projectId!).order("date").limit(500);
      if (error) throw error;
      return (data ?? []).map((d) => ({ id: d.id, date: d.date, name: d.name, countryCode: d.country_code.trim(), source: "meu" as const }));
    }),
  });
}

/** Official holidays for one country in the next 90 days. */
export function useRadarCountryDates(iso2: string) {
  return useQuery({
    queryKey: radarKeys.dates(iso2), enabled: Boolean(iso2), staleTime: 10 * 60_000,
    queryFn: withSessionRetry(async (): Promise<(RadarDateItem & { collectedAt: string })[]> => {
      const today = new Date().toISOString().slice(0, 10);
      const until = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
      const { data, error } = await supabase.from("radar_dates").select("id,date,name,local_name,country_code,collected_at").eq("country_code", iso2).gte("date", today).lte("date", until).order("date").limit(60);
      if (error) throw error;
      return (data ?? []).map((d) => ({ id: d.id, date: d.date, name: d.local_name && d.local_name !== d.name ? `${d.name} (${d.local_name})` : d.name, countryCode: d.country_code.trim(), source: "nager" as const, collectedAt: d.collected_at }));
    }),
  });
}

/** Number of real attention signals (Wikipédia + YouTube) per country. */
export function useRadarAttentionCounts() {
  return useQuery({
    queryKey: radarKeys.attention, staleTime: 10 * 60_000,
    queryFn: withSessionRetry(async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.from("radar_globe_points").select("iso2,layer,signals").in("layer", ["interesse", "video"]);
      if (error) throw error;
      const out: Record<string, number> = {};
      for (const r of data ?? []) { const iso = String(r.iso2 ?? "").trim(); if (iso) out[iso] = (out[iso] ?? 0) + Number(r.signals ?? 0); }
      return out;
    }),
  });
}

/** Signals + next holiday for the countries being compared. */
export function useRadarCompare(isos: string[]) {
  return useQuery({
    queryKey: radarKeys.compare(isos), enabled: isos.length > 0, staleTime: 10 * 60_000,
    queryFn: withSessionRetry(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const until = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
      const [sig, dates] = await Promise.all([
        supabase.from("radar_signals").select("country_code,signal_type,term,value,unit,window_label,collected_at,source_url,methodology,radar_sources(name)").in("country_code", isos).in("signal_type", ["contexto", "interesse", "video"]).order("collected_at", { ascending: false }).limit(600),
        supabase.from("radar_dates").select("country_code,date,name,collected_at").in("country_code", isos).gte("date", today).lte("date", until).order("date").limit(120),
      ]);
      if (sig.error) throw sig.error;
      if (dates.error) throw dates.error;
      const signals: CompareSignal[] = (sig.data ?? []).map((r) => ({
        country_code: String(r.country_code).trim(), signal_type: r.signal_type, term: r.term, value: r.value == null ? null : Number(r.value), unit: r.unit,
        window_label: r.window_label, collected_at: r.collected_at, source_url: r.source_url, methodology: r.methodology,
        source_name: (r as unknown as { radar_sources: { name: string } | null }).radar_sources?.name ?? "Fonte do Radar",
      }));
      const nextDates: Record<string, { date: string; name: string; collectedAt: string }> = {};
      for (const d of dates.data ?? []) { const iso = String(d.country_code).trim(); if (!nextDates[iso]) nextDates[iso] = { date: d.date, name: d.name, collectedAt: d.collected_at }; }
      return { signals, nextDates };
    }),
  });
}

/** Cached recent signals + upcoming dates across countries for the Cross-Source Intelligence Engine. */
export function useRadarCrossSourceSignals(enabled = true) {
  return useQuery({
    queryKey: radarKeys.crossSource,
    enabled,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: withSessionRetry(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const until = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
      const [sig, dates, countries] = await Promise.all([
        supabase
          .from("radar_signals")
          .select("id,signal_type,country_code,term,value,unit,trend,collected_at,category,radar_sources(slug,name,cadence_minutes)")
          .order("collected_at", { ascending: false })
          .limit(600),
        supabase
          .from("radar_dates")
          .select("country_code,date,name")
          .gte("date", today)
          .lte("date", until)
          .order("date")
          .limit(120),
        supabase.from("radar_countries").select("iso2,name_pt"),
      ]);
      if (sig.error) throw sig.error;
      if (dates.error) throw dates.error;
      if (countries.error) throw countries.error;
      const countryNames: Record<string, string> = {};
      for (const c of countries.data ?? []) {
        const iso = String(c.iso2).trim().toUpperCase();
        if (iso) countryNames[iso] = c.name_pt;
      }
      const signals = (sig.data ?? []).map((r) => {
        const src = (r as unknown as { radar_sources: { slug: string; name: string; cadence_minutes: number | null } | null }).radar_sources;
        return {
          id: r.id,
          sourceSlug: src?.slug ?? "",
          sourceName: src?.name ?? "Fonte do Radar",
          signalType: r.signal_type,
          countryCode: String(r.country_code).trim().toUpperCase(),
          term: r.term,
          value: r.value == null ? null : Number(r.value),
          unit: r.unit,
          trend: r.trend,
          collectedAt: r.collected_at,
          cadenceMinutes: src?.cadence_minutes ?? null,
          category: r.category,
        };
      });
      const rawDates = (dates.data ?? []).map((d) => ({
        countryCode: String(d.country_code).trim().toUpperCase(),
        date: d.date,
        name: d.name,
      }));
      return { signals, dates: rawDates, countryNames };
    }),
  });
}
