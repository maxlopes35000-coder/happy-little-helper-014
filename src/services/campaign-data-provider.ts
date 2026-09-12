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
}> {
  const settled = await Promise.allSettled(
    providers.map(async (provider) => ({
      channel: provider.channel,
      snapshots: await provider.syncCampaignMetrics(since),
    })),
  );

  const snapshots: CampaignMetricSnapshot[] = [];
  const failures: { channel: AdChannel; error: string }[] = [];

  for (const result of settled) {
    if (result.status === "fulfilled") snapshots.push(...result.value.snapshots);
    else failures.push({ channel: "meta", error: result.reason instanceof Error ? result.reason.message : "Campaign sync failed" });
  }

  return { snapshots, failures };
}
