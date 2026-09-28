export type AdChannel = "meta" | "google" | "tiktok" | "kwai" | "pinterest" | "snapchat" | "linkedin" | "microsoft";
export type AdEntityLevel = "campaign" | "ad_set" | "ad" | "creative";
export type AdEntity = { id: string; providerId: string; parentId?: string; level: AdEntityLevel; channel: AdChannel; name: string; status?: string; observedAt: string; source: string };
export type CampaignMetricSnapshot = { campaignId: string; providerCampaignId?: string; channel: AdChannel; observedAt: string; spendCents: number; impressions: number; clicks: number; conversions: number; revenueCents?: number; source?: string };
export type NormalizedAdMetrics = CampaignMetricSnapshot & { ctr: number; cpcCents: number | null; cpmCents: number | null; cpaCents: number | null; roas: number | null; profitCents: number | null };

export type AdsSyncStatus = "live" | "stale" | "syncing" | "error" | "not_connected";
export type AdsEvidenceStatus = "observed" | "estimated" | "demo";
export type AdsSyncMetadata = { evidenceStatus: AdsEvidenceStatus; syncStatus: AdsSyncStatus; source?: string; sourceUrl?: string; collectedAt?: string; updatedAt?: string; nextRefreshAt?: string; confidence?: number; syncError?: string };

export function normalizeAdMetrics(snapshot: CampaignMetricSnapshot): NormalizedAdMetrics {
  const { spendCents, impressions, clicks, conversions, revenueCents } = snapshot;
  return {
    ...snapshot,
    ctr: impressions > 0 ? clicks / impressions : 0,
    cpcCents: clicks > 0 ? spendCents / clicks : null,
    cpmCents: impressions > 0 ? (spendCents / impressions) * 1000 : null,
    cpaCents: conversions > 0 ? spendCents / conversions : null,
    roas: revenueCents !== undefined && spendCents > 0 ? revenueCents / spendCents : null,
    profitCents: revenueCents !== undefined ? revenueCents - spendCents : null,
  };
}

export type GoogleAdsSyncWindow = { since: Date; until: Date };
export function normalizeGoogleAdsSyncWindow(window: GoogleAdsSyncWindow): GoogleAdsSyncWindow { if (!(window.since instanceof Date) || !(window.until instanceof Date) || Number.isNaN(window.since.getTime()) || Number.isNaN(window.until.getTime())) throw new Error("Google Ads sync window contains an invalid date"); if (window.until < window.since) throw new Error("Google Ads sync window is invalid"); return { since: new Date(window.since.getTime()), until: new Date(window.until.getTime()) }; }
export type MetaAdsConnectionConfig = { accessTokenConfigured: boolean; adAccountIdConfigured: boolean };\nexport function missingMetaAdsRequirements(config: MetaAdsConnectionConfig): string[] {\n  const missing: string[] = [];\n  if (!config.accessTokenConfigured) missing.push("accessToken");\n  if (!config.adAccountIdConfigured) missing.push("adAccountId");\n  return missing;\n}\nexport function assessMetaAdsReadiness(config: MetaAdsConnectionConfig): CampaignProviderReadiness {\n  const missing = missingMetaAdsRequirements(config);\n  const configured = missing.length === 0;\n  return configured\n    ? { channel: "meta", configured: true, connected: false, lastError: "Meta connection not verified" }\n    : { channel: "meta", configured: false, connected: false, lastError: "Meta Ads requirements missing: " + missing.join(", ") };\n}\nexport type GoogleAdsConnectionConfig = { developerTokenConfigured: boolean; customerIdConfigured: boolean; oauthAuthorized: boolean };
export function missingGoogleAdsRequirements(config: GoogleAdsConnectionConfig): string[] { const missing: string[] = []; if (!config.developerTokenConfigured) missing.push("developerToken"); if (!config.customerIdConfigured) missing.push("customerId"); if (!config.oauthAuthorized) missing.push("oauthAuthorization"); return missing; }
export type CampaignProviderReadiness = { channel: AdChannel; configured: boolean; connected: boolean; lastError?: string };
export function assessGoogleAdsReadiness(config: GoogleAdsConnectionConfig): CampaignProviderReadiness { const missing = missingGoogleAdsRequirements(config); const configured = !missing.includes("developerToken") && !missing.includes("customerId"); const connected = missing.length === 0; const base = { channel: "google" as const, configured, connected }; return connected ? base : { ...base, lastError: !configured ? "Developer token and Customer ID are required" : "OAuth authorization required" }; }
export type CampaignDataProvider = { readonly channel: AdChannel; syncCampaignMetrics(since: Date): Promise<CampaignMetricSnapshot[]>; validateSnapshot?: (snapshot: CampaignMetricSnapshot) => boolean; readiness?: () => Promise<CampaignProviderReadiness> };

export async function syncCampaignProviders(providers: CampaignDataProvider[], since: Date) {
  const settled = await Promise.allSettled(providers.map(async (provider) => { try { return { channel: provider.channel, snapshots: await provider.syncCampaignMetrics(since), error: null as string | null }; } catch (error) { return { channel: provider.channel, snapshots: [] as CampaignMetricSnapshot[], error: error instanceof Error ? error.message : "Campaign sync failed" }; } }));
  const snapshots: CampaignMetricSnapshot[] = []; const failures: { channel: AdChannel; error: string }[] = []; let rejectedSnapshots = 0;
  for (const result of settled) { if (result.status !== "fulfilled") continue; const validator = providers.find((provider) => provider.channel === result.value.channel)?.validateSnapshot ?? validateCampaignMetricSnapshot; const validSnapshots = result.value.snapshots.filter(validator); rejectedSnapshots += result.value.snapshots.length - validSnapshots.length; snapshots.push(...validSnapshots); if (result.value.error) failures.push({ channel: result.value.channel, error: result.value.error }); }
  const successfulChannels = [...new Set(snapshots.map((snapshot) => snapshot.channel))]; const failedChannels = [...new Set(failures.map((failure) => failure.channel))];
  const providerHealth = Object.fromEntries(AD_CHANNELS.map((channel) => [channel, successfulChannels.includes(channel) ? "healthy" : failedChannels.includes(channel) ? "failed" : "idle"])) as Record<AdChannel, "healthy" | "failed" | "idle">;
  const lastObservedAt = snapshots.reduce<Partial<Record<AdChannel, string>>>((latest, snapshot) => { if (!latest[snapshot.channel] || snapshot.observedAt > latest[snapshot.channel]!) latest[snapshot.channel] = snapshot.observedAt; return latest; }, {});
  return { snapshots, failures, successfulChannels, failedChannels, providerHealth, lastObservedAt, partialFailure: failures.length > 0 && successfulChannels.length > 0, rejectedSnapshots };
}

export async function checkCampaignProviderReadiness(providers: CampaignDataProvider[]) { const results: CampaignProviderReadiness[] = []; for (const provider of providers) { if (!provider.readiness) { results.push({ channel: provider.channel, configured: false, connected: false, lastError: "Readiness check not implemented" }); continue; } try { results.push(await provider.readiness()); } catch (error) { results.push({ channel: provider.channel, configured: false, connected: false, lastError: error instanceof Error ? error.message : "Readiness check failed" }); } } return results; }
export function validateCampaignMetricSnapshot(snapshot: CampaignMetricSnapshot): boolean { return Boolean(snapshot.campaignId && snapshot.channel && !Number.isNaN(Date.parse(snapshot.observedAt)) && [snapshot.spendCents, snapshot.impressions, snapshot.clicks, snapshot.conversions].every((value) => Number.isFinite(value) && value >= 0)); }

export const AD_CHANNELS: readonly AdChannel[] = ["meta", "google", "tiktok", "kwai", "pinterest", "snapchat", "linkedin", "microsoft"];
