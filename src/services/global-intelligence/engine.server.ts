import { computeOfferIntelligence } from "./engine-core";
import type { EngineObservation, EngineOffer } from "./market-signal-collector";
import { resolveWeights } from "./opportunity-scorer";
import type { MarketCriterion, MarketSource, PesoCriterio, SinalMercado } from "./types";

const PAGE = 200;
const MAX_OFFERS = 5000;
const SIGNAL_LOOKBACK_DAYS = 180;

export type EngineRunSummary = {
  runId: string | null;
  offersScanned: number;
  signalsCollected: number;
  scoresWritten: number;
  offersWithoutSignals: number;
  geoRowsWritten: number;
};

/**
 * NinjaGlobalIntelligenceEngine — scheduled job (never per user request).
 * Reads offers + observations, stores normalized signals, writes opportunity_scores and
 * geo_demand_index so the Radar and the Globe only read precomputed rows.
 */
export async function runNinjaGlobalIntelligenceEngine(now: Date = new Date()): Promise<EngineRunSummary> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const summary: EngineRunSummary = { runId: null, offersScanned: 0, signalsCollected: 0, scoresWritten: 0, offersWithoutSignals: 0, geoRowsWritten: 0 };

  const { data: run } = await db.from("intelligence_engine_runs").insert({ status: "running" }).select("id").single();
  summary.runId = run?.id ?? null;

  try {
    const lookback = new Date(now.getTime() - SIGNAL_LOOKBACK_DAYS * 86_400_000).toISOString();
    const weightCache = new Map<string, PesoCriterio[]>();

    for (let from = 0; from < MAX_OFFERS; from += PAGE) {
      const { data: offerRows, error: offerError } = await db
        .from("market_radar_offers")
        .select("id,organization_id,project_id,offer_name,country_code,source,active_distinct_ads,last_seen_at")
        .order("id")
        .range(from, from + PAGE - 1);
      if (offerError) throw offerError;
      if (!offerRows?.length) break;
      summary.offersScanned += offerRows.length;
      const ids = offerRows.map((o) => o.id);

      const missingOrgs = [...new Set(offerRows.map((o) => o.organization_id))].filter((org) => !weightCache.has(org));
      if (missingOrgs.length) {
        const { data: weightRows, error } = await db.from("opportunity_score_weights").select("organization_id,criterion,weight").in("organization_id", missingOrgs);
        if (error) throw error;
        for (const org of missingOrgs) {
          const overrides = (weightRows ?? []).filter((w) => w.organization_id === org).map((w) => ({ criterio: w.criterion as MarketCriterion, peso: Number(w.weight) }));
          weightCache.set(org, resolveWeights(overrides));
        }
      }

      const [{ data: obsRows, error: obsError }, { data: signalRows, error: sigError }] = await Promise.all([
        db.from("market_radar_observations").select("id,offer_id,source,source_url,observed_at,ad_age_days,demand_value,demand_unit,evidence_status").in("offer_id", ids),
        db.from("market_signals").select("offer_id,source,criterion,normalized_value,collected_at,country_code").in("offer_id", ids).gte("collected_at", lookback),
      ]);
      if (obsError) throw obsError;
      if (sigError) throw sigError;

      const signalInserts: Array<Record<string, unknown>> = [];
      const scoreUpserts: Array<Record<string, unknown>> = [];
      const geoInserts: Array<Record<string, unknown>> = [];
      const noScore: string[] = [];

      for (const row of offerRows) {
        const offer: EngineOffer = {
          id: row.id, organizationId: row.organization_id, projectId: row.project_id, offerName: row.offer_name,
          countryCode: row.country_code, source: row.source, activeDistinctAds: row.active_distinct_ads, lastSeenAt: row.last_seen_at,
        };
        const observations: EngineObservation[] = (obsRows ?? []).filter((o) => o.offer_id === row.id).map((o) => ({
          id: o.id, source: o.source, sourceUrl: o.source_url, observedAt: o.observed_at,
          adAgeDays: o.ad_age_days, demandValue: o.demand_value, demandUnit: o.demand_unit, evidenceStatus: o.evidence_status,
        }));
        const storedSignals: SinalMercado[] = (signalRows ?? []).filter((s) => s.offer_id === row.id).map((s) => ({
          fonte: s.source as MarketSource, criterio: s.criterion as MarketCriterion, valorNormalizado: Number(s.normalized_value),
          coletadoEm: s.collected_at, paisCodigo: s.country_code,
        }));
        const weights = weightCache.get(row.organization_id)!;
        const intel = computeOfferIntelligence({ offer, observations, storedSignals, weights, now });

        for (const s of intel.newSignals) {
          signalInserts.push({
            organization_id: offer.organizationId, project_id: offer.projectId, offer_id: offer.id,
            source: s.fonte, criterion: s.criterio, raw_value: s.rawValue, raw_unit: s.rawUnit,
            normalized_value: s.valorNormalizado, normalization_method: s.method, country_code: s.paisCodigo ?? null,
            source_ref: s.sourceRef, source_url: s.sourceUrl, collected_at: new Date(s.coletadoEm).toISOString(),
          });
        }
        if (!intel.score) { noScore.push(offer.id); continue; }
        scoreUpserts.push({
          offer_id: offer.id, organization_id: offer.organizationId, project_id: offer.projectId,
          opportunity_score: intel.score.opportunityScore, sources_used: intel.score.fontesUsadas,
          criteria_used: intel.score.criteriosUsados, missing_criteria: intel.score.criteriosFaltando,
          weights_applied: intel.score.pesosAplicados, trend: intel.score.trend, trend_basis: intel.score.trendBasis,
          seasonal_matches: intel.score.seasonal, calculated_at: now.toISOString(),
        });
        for (const g of intel.geo) {
          geoInserts.push({
            country_code: g.countryCode, offer_id: offer.id, organization_id: offer.organizationId, project_id: offer.projectId,
            intensity: g.intensity, sources_used: g.sourcesUsed, signal_count: g.signalCount, updated_at: now.toISOString(),
          });
        }
      }

      if (signalInserts.length) {
        const { error } = await db.from("market_signals").upsert(signalInserts as never, { onConflict: "offer_id,source,criterion,source_ref", ignoreDuplicates: true });
        if (error) throw error;
        summary.signalsCollected += signalInserts.length;
      }
      if (scoreUpserts.length) {
        const { error } = await db.from("opportunity_scores").upsert(scoreUpserts as never, { onConflict: "offer_id" });
        if (error) throw error;
        summary.scoresWritten += scoreUpserts.length;
      }
      if (noScore.length) {
        const { error } = await db.from("opportunity_scores").delete().in("offer_id", noScore);
        if (error) throw error;
        summary.offersWithoutSignals += noScore.length;
      }
      const { error: geoDeleteError } = await db.from("geo_demand_index").delete().in("offer_id", ids);
      if (geoDeleteError) throw geoDeleteError;
      if (geoInserts.length) {
        const { error } = await db.from("geo_demand_index").insert(geoInserts as never);
        if (error) throw error;
        summary.geoRowsWritten += geoInserts.length;
      }
      if (offerRows.length < PAGE) break;
    }

    if (summary.runId) {
      await db.from("intelligence_engine_runs").update({
        status: "success", finished_at: new Date().toISOString(), offers_scanned: summary.offersScanned,
        signals_collected: summary.signalsCollected, scores_written: summary.scoresWritten,
        offers_without_signals: summary.offersWithoutSignals, geo_rows_written: summary.geoRowsWritten,
      }).eq("id", summary.runId);
    }
    return summary;
  } catch (error) {
    const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "engine_failed";
    if (summary.runId) {
      await db.from("intelligence_engine_runs").update({ status: "error", finished_at: new Date().toISOString(), error_message: message.slice(0, 500) }).eq("id", summary.runId);
    }
    throw error;
  }
}
