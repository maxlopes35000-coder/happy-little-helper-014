export type AdChannel = "meta" | "google";

export type CampaignMetricSnapshot = {
  campaignId: string;
  channel: AdChannel;
  observedAt: string;
  spendCents: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenueCents?: number;
};

export type CampaignDataProvider = {
  readonly channel: AdChannel;
  syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]>;
};

/**
 * Provider-neutral boundary for official advertising APIs.
 * Concrete providers must report their source and timestamp; failed providers
 * are isolated so other channels can continue syncing.
 */
export async function syncCampaignProviders(
  providers: CampaignDataProvider[],
  since: Date,
): Promise<{
  snapshots: CampaignMetricSnapshot[];
  failures: { channel: AdChannel; error: string }[];
  successfulChannels: AdChannel[];
  failedChannels: AdChannel[];
  providerHealth: Record<AdChannel, "healthy" | "failed" | "idle">;
  partialFailure: boolean;
}> {
  const settled = await Promise.allSettled(
    providers.map(async (provider) => {
      try {
        return { channel: provider.channel, snapshots: await provider.syncCampaignMetrics(since), error: null as string | null };
      } catch (error) {
        return { channel: provider.channel, snapshots: [] as CampaignMetricSnapshot[], error: error instanceof Error ? error.message : "Campaign sync failed" };
      }
    }),
  );

  const snapshots: CampaignMetricSnapshot[] = [];
  const failures: { channel: AdChannel; error: string }[] = [];

  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    snapshots.push(...result.value.snapshots);
    if (result.value.error) failures.push({ channel: result.value.channel, error: result.value.error });
  }

  const successfulChannels = [...new Set(snapshots.map((snapshot) => snapshot.channel))];
  const failedChannels = [...new Set(failures.map((failure) => failure.channel))];
  const providerHealth: Record<AdChannel, "healthy" | "failed" | "idle"> = {
    meta: successfulChannels.includes("meta") ? "healthy" : failedChannels.includes("meta") ? "failed" : "idle",
    google: successfulChannels.includes("google") ? "healthy" : failedChannels.includes("google") ? "failed" : "idle",
  };
  return {
    snapshots,
    failures,
    successfulChannels,
    failedChannels,
    providerHealth,
    partialFailure: failures.length > 0 && successfulChannels.length > 0,
  };
}
