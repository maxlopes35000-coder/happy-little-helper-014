import type { CampaignDataProvider, CampaignMetricSnapshot } from "./campaign-data-provider";
import {
  persistCampaignMetrics,
  summarizeMetricFreshness,
  type DailyMetricStore,
  type MetricFreshnessSummary,
} from "./daily-metrics-persistence";
import { syncCampaignProviders } from "./campaign-data-provider";
import {
  unifyObservedAdsMetrics,
  type UnifiedAdsMetrics,
} from "./ads-metrics-unification";

export const DEFAULT_METRIC_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type DailyMetricsSyncResult = {
  snapshots: CampaignMetricSnapshot[];
  unifiedMetrics: UnifiedAdsMetrics;
  freshness: MetricFreshnessSummary;
  persisted: number;
  failed: number;
  rejectedSnapshots: number;
  partialFailure: boolean;
  providerHealth: Record<"meta" | "google" | "tiktok", "healthy" | "failed" | "idle">;
  lastObservedAt: Partial<Record<"meta" | "google" | "tiktok", string>>;
};

function toUnifiedMetrics(snapshots: CampaignMetricSnapshot[]): UnifiedAdsMetrics {
  return unifyObservedAdsMetrics(
    snapshots.filter((snapshot): snapshot is CampaignMetricSnapshot & { channel: "meta" | "google" | "tiktok" } => snapshot.channel === "meta" || snapshot.channel === "google" || snapshot.channel === "tiktok").map((snapshot) => ({
      provider: snapshot.channel,
      campaignId: snapshot.campaignId,
      impressions: snapshot.impressions,
      clicks: snapshot.clicks,
      conversions: snapshot.conversions,
      spendCents: snapshot.spendCents,
      revenueCents: snapshot.revenueCents ?? 0,
      observedAt: snapshot.observedAt,
    })),
  );
}

/**
 * Canonical orchestration boundary: official ad-provider observations are
 * validated, consolidated and persisted into daily_metrics without replacing
 * prior data.
 */
export async function syncAndPersistDailyMetrics(
  providers: CampaignDataProvider[],
  store: DailyMetricStore,
  projectId: string,
  since: Date,
): Promise<DailyMetricsSyncResult> {
  const synced = await syncCampaignProviders(providers, since);
  const persistedResult = await persistCampaignMetrics(store, projectId, synced.snapshots);
  return {
    snapshots: synced.snapshots,
    unifiedMetrics: toUnifiedMetrics(synced.snapshots),
    freshness: summarizeMetricFreshness(synced.snapshots, DEFAULT_METRIC_MAX_AGE_MS),
    ...persistedResult,
    rejectedSnapshots: synced.rejectedSnapshots,
    partialFailure: synced.partialFailure || persistedResult.failed > 0,
    providerHealth: {
      meta: synced.providerHealth.meta,
      google: synced.providerHealth.google,
      tiktok: synced.providerHealth.tiktok,
    },
    lastObservedAt: {
      ...(synced.lastObservedAt.meta ? { meta: synced.lastObservedAt.meta } : {}),
      ...(synced.lastObservedAt.google ? { google: synced.lastObservedAt.google } : {}),
      ...(synced.lastObservedAt.tiktok ? { tiktok: synced.lastObservedAt.tiktok } : {}),
    },
  };
}
