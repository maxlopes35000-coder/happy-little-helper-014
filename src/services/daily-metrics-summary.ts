import type { CampaignMetricSnapshot } from "./campaign-data-provider";
export type DailyMetricsSummary = { spendCents: number; impressions: number; clicks: number; conversions: number; revenueCents: number; channels: { meta: number; google: number }; campaigns: number; days: number };
export type MetricsPeriod = "today" | "yesterday" | "7d" | "30d";
export function filterSnapshotsByPeriod(snapshots: CampaignMetricSnapshot[], period: MetricsPeriod, now = new Date()): CampaignMetricSnapshot[] {
  const end = now.getTime(); const start = period === "today" ? startOfDay(now).getTime() : period === "yesterday" ? startOfDay(addDays(now, -1)).getTime() : startOfDay(addDays(now, period === "7d" ? -6 : -29)).getTime();
  const endExclusive = period === "yesterday" ? startOfDay(now).getTime() : end;
  return snapshots.filter((snapshot) => { const time = Date.parse(snapshot.observedAt); return Number.isFinite(time) && time >= start && time < (period === "today" ? startOfDay(addDays(now, 1)).getTime() : endExclusive); });
}
function startOfDay(date: Date) { const result = new Date(date); result.setHours(0, 0, 0, 0); return result; }
function addDays(date: Date, days: number) { const result = new Date(date); result.setDate(result.getDate() + days); return result; }
/** Aggregates persisted/provider snapshots without introducing demo values. */
export function summarizeDailyMetrics(snapshots: CampaignMetricSnapshot[]): DailyMetricsSummary {
  const dates = new Set<string>(); const campaigns = new Set<string>(); let spendCents = 0; let impressions = 0; let clicks = 0; let conversions = 0; let revenueCents = 0; const channels = { meta: 0, google: 0 };
  for (const snapshot of snapshots) { spendCents += Math.max(0, Math.floor(snapshot.spendCents)); impressions += Math.max(0, Math.floor(snapshot.impressions)); clicks += Math.max(0, Math.floor(snapshot.clicks)); conversions += Math.max(0, snapshot.conversions); revenueCents += Math.max(0, Math.floor(snapshot.revenueCents ?? 0)); campaigns.add(`${snapshot.channel}:${snapshot.campaignId}`); dates.add(snapshot.observedAt.slice(0, 10)); channels[snapshot.channel] += 1; }
  return { spendCents, impressions, clicks, conversions, revenueCents, channels, campaigns: campaigns.size, days: dates.size };
}
