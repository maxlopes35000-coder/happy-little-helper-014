import type { CampaignDataProvider, CampaignMetricSnapshot } from "./campaign-data-provider";
import { persistCampaignMetrics, type DailyMetricStore } from "./daily-metrics-persistence";
import { syncCampaignProviders } from "./campaign-data-provider";

export type DailyMetricsSyncResult = {
  snapshots: CampaignMetricSnapshot[];
  persisted: number;
  failed: number;
  rejectedSnapshots: number;
  partialFailure: boolean;
  providerHealth: Record<"meta" | "google", "healthy" | "failed" | "idle">;
  lastObservedAt: Partial<Record<"meta" | "google", string>>;
};

/**
 * Canonical orchestration boundary: official ad-provider observations are
 * validated, then persisted into daily_metrics without replacing prior data.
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
    ...persistedResult,
    rejectedSnapshots: synced.rejectedSnapshots,
    partialFailure: synced.partialFailure || persistedResult.failed > 0,
    providerHealth: synced.providerHealth,
    lastObservedAt: synced.lastObservedAt,
  };
}
