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
  source?: string;
};

export type GoogleAdsSyncWindow = {
  since: Date;
  until: Date;
};

export function normalizeGoogleAdsSyncWindow(window: GoogleAdsSyncWindow): GoogleAdsSyncWindow {
  if (!(window.since instanceof Date) || !(window.until instanceof Date) || Number.isNaN(window.since.getTime()) || Number.isNaN(window.until.getTime())) {
    throw new Error("Google Ads sync window contains an invalid date");
  }
  if (window.until < window.since) throw new Error("Google Ads sync window is invalid");
  return { since: new Date(window.since.getTime()), until: new Date(window.until.getTime()) };
}

export type GoogleAdsConnectionConfig = {
  developerTokenConfigured: boolean;
  customerIdConfigured: boolean;
  oauthAuthorized: boolean;
};

export function missingGoogleAdsRequirements(config: GoogleAdsConnectionConfig): string[] {
  const missing: string[] = [];
  if (!config.developerTokenConfigured) missing.push("developerToken");
  if (!config.customerIdConfigured) missing.push("customerId");
  if (!config.oauthAuthorized) missing.push("oauthAuthorization");
  return missing;
}

export function assessGoogleAdsReadiness(config: GoogleAdsConnectionConfig): CampaignProviderReadiness {
  const missing = missingGoogleAdsRequirements(config);
  const configured = !missing.includes("developerToken") && !missing.includes("customerId");
  const connected = missing.length === 0;
  return { channel: "google", configured, connected, lastError: connected ? undefined : !configured ? "Developer token and Customer ID are required" : "OAuth authorization required" };
}

export type CampaignProviderReadiness = {
  channel: AdChannel;
  configured: boolean;
  connected: boolean;
  lastError?: string;
};

export type CampaignDataProvider = {
  readonly channel: AdChannel;
  syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]>;
  validateSnapshot?: (snapshot: CampaignMetricSnapshot) => boolean;
  readiness?: () => Promise<CampaignProviderReadiness>;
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
  lastObservedAt: Partial<Record<AdChannel, string>>;
  partialFailure: boolean;
  rejectedSnapshots: number;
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
  let rejectedSnapshots = 0;

  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    const validSnapshots = result.value.snapshots.filter((snapshot) =>
      result.value.channel ? (providers.find((provider) => provider.channel === result.value.channel)?.validateSnapshot ?? validateCampaignMetricSnapshot)(snapshot) : false,
    );
    rejectedSnapshots += result.value.snapshots.length - validSnapshots.length;
    snapshots.push(...validSnapshots);
    if (result.value.error) failures.push({ channel: result.value.channel, error: result.value.error });
  }

  const successfulChannels = [...new Set(snapshots.map((snapshot) => snapshot.channel))];
  const failedChannels = [...new Set(failures.map((failure) => failure.channel))];
  const providerHealth: Record<AdChannel, "healthy" | "failed" | "idle"> = {
    meta: successfulChannels.includes("meta") ? "healthy" : failedChannels.includes("meta") ? "failed" : "idle",
    google: successfulChannels.includes("google") ? "healthy" : failedChannels.includes("google") ? "failed" : "idle",
  };
  const lastObservedAt = snapshots.reduce<Partial<Record<AdChannel, string>>>((latest, snapshot) => {
    if (!latest[snapshot.channel] || snapshot.observedAt > latest[snapshot.channel]!) latest[snapshot.channel] = snapshot.observedAt;
    return latest;
  }, {});

  return {
    snapshots,
    failures,
    successfulChannels,
    failedChannels,
    providerHealth,
    lastObservedAt,
    partialFailure: failures.length > 0 && successfulChannels.length > 0,
    rejectedSnapshots,
  };
}


/**
 * Checks provider configuration without fabricating a live API connection.
 * Providers that do not expose readiness remain explicitly unverified.
 */
export async function checkCampaignProviderReadiness(providers: CampaignDataProvider[]) {
  const results: CampaignProviderReadiness[] = [];
  for (const provider of providers) {
    if (!provider.readiness) {
      results.push({ channel: provider.channel, configured: false, connected: false, lastError: "Readiness check not implemented" });
      continue;
    }
    try {
      results.push(await provider.readiness());
    } catch (error) {
      results.push({ channel: provider.channel, configured: false, connected: false, lastError: error instanceof Error ? error.message : "Readiness check failed" });
    }
  }
  return results;
}


/** Rejects malformed campaign data before it reaches analytics. */
export function validateCampaignMetricSnapshot(snapshot: CampaignMetricSnapshot): boolean {
  return Boolean(
    snapshot.campaignId &&
    snapshot.channel &&
    !Number.isNaN(Date.parse(snapshot.observedAt)) &&
    [snapshot.spendCents, snapshot.impressions, snapshot.clicks, snapshot.conversions].every((value) => Number.isFinite(value) && value >= 0),
  );
}
