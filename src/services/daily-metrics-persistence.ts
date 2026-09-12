import type {
  AdChannel,
  CampaignDataProvider,
  CampaignMetricSnapshot,
} from "./campaign-data-provider";

export type DailyMetricRow = CampaignMetricSnapshot & {
  projectId: string;
};

export type DailyMetricStore = {
  upsert(row: DailyMetricRow): Promise<void>;
};

/**
 * Persists provider snapshots independently. A single failed row must not
 * erase previously observed metrics from another campaign or channel.
 */
export async function persistCampaignMetrics(
  store: DailyMetricStore,
  projectId: string,
  snapshots: CampaignMetricSnapshot[],
): Promise<{ persisted: number; failed: number }> {
  let persisted = 0;
  let failed = 0;

  for (const snapshot of snapshots) {
    try {
      await store.upsert({ ...snapshot, projectId });
      persisted += 1;
    } catch {
      failed += 1;
    }
  }

  return { persisted, failed };
}

export function metricChannel(snapshot: CampaignMetricSnapshot): AdChannel {
  return snapshot.channel;
}

export function isFreshMetric(snapshot: CampaignMetricSnapshot, maxAgeMs: number) {
  return Date.now() - new Date(snapshot.observedAt).getTime() <= maxAgeMs;
}


export type MetricFreshnessSummary = {
  total: number;
  fresh: number;
  stale: number;
};

/** Summarizes freshness so dashboards can disclose stale external data. */
export function summarizeMetricFreshness(
  snapshots: CampaignMetricSnapshot[],
  maxAgeMs: number,
): MetricFreshnessSummary {
  let fresh = 0;
  for (const snapshot of snapshots) {
    if (isFreshMetric(snapshot, maxAgeMs)) fresh += 1;
  }
  return { total: snapshots.length, fresh, stale: snapshots.length - fresh };
}


export type MetricSyncHealth = {
  persisted: number;
  failed: number;
  failureRate: number;
  healthy: boolean;
};

/** Operational health signal for sync jobs; never hides partial failures. */
export function summarizeMetricSyncHealth(
  result: { persisted: number; failed: number },
): MetricSyncHealth {
  const total = result.persisted + result.failed;
  const failureRate = total === 0 ? 0 : result.failed / total;
  return {
    ...result,
    failureRate,
    healthy: result.failed === 0,
  };
}
