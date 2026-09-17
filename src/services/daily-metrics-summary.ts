import type { AdChannel, CampaignMetricSnapshot } from "./campaign-data-provider";

export type DailyMetricsSummary = {
  spendCents: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenueCents: number;
  channels: Record<AdChannel, number>;
  campaigns: number;
  days: number;
};
export type MetricsPeriod = "today" | "yesterday" | "7d" | "30d";

export function filterSnapshotsByPeriod(snapshots: CampaignMetricSnapshot[], period: MetricsPeriod, now = new Date()): CampaignMetricSnapshot[] {
  const today = startOfDay(now);
  const start = period === "today" ? today : period === "yesterday" ? addDays(today, -1) : addDays(today, period === "7d" ? -6 : -29);
  const endExclusive = period === "today" ? addDays(today, 1) : period === "yesterday" ? today : addDays(today, 1);
  return snapshots.filter((snapshot) => { const time = Date.parse(snapshot.observedAt); return Number.isFinite(time) && time >= start.getTime() && time < endExclusive.getTime(); });
}
function startOfDay(date: Date) { const result = new Date(date); result.setHours(0, 0, 0, 0); return result; }
function addDays(date: Date, days: number) { const result = new Date(date); result.setDate(result.getDate() + days); return result; }

/** Aggregates persisted/provider snapshots without introducing demo values. */
export function summarizeDailyMetrics(snapshots: CampaignMetricSnapshot[]): DailyMetricsSummary {
  const dates = new Set<string>();
  const campaigns = new Set<string>();
  let spendCents = 0;
  let impressions = 0;
  let clicks = 0;
  let conversions = 0;
  let revenueCents = 0;
  const channels = Object.fromEntries(AD_CHANNELS.map((channel) => [channel, 0])) as Record<AdChannel, number>;

  for (const snapshot of snapshots) {
    spendCents += Math.max(0, Math.floor(snapshot.spendCents));
    impressions += Math.max(0, Math.floor(snapshot.impressions));
    clicks += Math.max(0, Math.floor(snapshot.clicks));
    conversions += Math.max(0, snapshot.conversions);
    revenueCents += Math.max(0, Math.floor(snapshot.revenueCents ?? 0));
    campaigns.add(`${snapshot.channel}:${snapshot.campaignId}`);
    dates.add(snapshot.observedAt.slice(0, 10));
    channels[snapshot.channel] += 1;
  }
  return { spendCents, impressions, clicks, conversions, revenueCents, channels, campaigns: campaigns.size, days: dates.size };
}

const AD_CHANNELS: readonly AdChannel[] = ["meta", "google", "tiktok", "kwai", "pinterest", "snapchat", "linkedin", "microsoft"];
