import { describe, expect, it } from "vitest";
import { filterSnapshotsByPeriod, summarizeDailyMetrics } from "./daily-metrics-summary";
import type { CampaignMetricSnapshot } from "./campaign-data-provider";

const base = new Date("2026-09-15T15:00:00.000Z");
const snapshot = (observedAt: string, campaignId: string, channel: CampaignMetricSnapshot["channel"] = "meta"): CampaignMetricSnapshot => ({ channel, campaignId, providerCampaignId: campaignId, observedAt, spendCents: 100, impressions: 1000, clicks: 50, conversions: 2, revenueCents: 500 });

describe("daily metrics summary", () => {
  it("filters today without mixing older snapshots", () => {
    const rows = [snapshot("2026-09-15T10:00:00.000Z", "today"), snapshot("2026-09-14T23:59:59.000Z", "yesterday")];
    expect(filterSnapshotsByPeriod(rows, "today", base).map((row) => row.campaignId)).toEqual(["today"]);
  });
  it("filters a seven-day calendar window", () => {
    const rows = [snapshot("2026-09-08T12:00:00.000Z", "outside"), snapshot("2026-09-09T12:00:00.000Z", "inside"), snapshot("2026-09-15T12:00:00.000Z", "today")];
    expect(filterSnapshotsByPeriod(rows, "7d", base).map((row) => row.campaignId)).toEqual(["inside", "today"]);
  });
  it("keeps aggregation free of demo values", () => {
    expect(summarizeDailyMetrics([snapshot("2026-09-15T10:00:00.000Z", "a")])).toEqual({ spendCents: 100, impressions: 1000, clicks: 50, conversions: 2, revenueCents: 500, channels: { meta: 1, google: 0, tiktok: 0, kwai: 0, pinterest: 0, snapchat: 0, linkedin: 0, microsoft: 0 }, campaigns: 1, days: 1 });
  });
  it("counts every documented provider channel independently", () => {
    const channels: CampaignMetricSnapshot["channel"][] = ["meta", "google", "tiktok", "kwai", "pinterest", "snapchat", "linkedin", "microsoft"];
    const summary = summarizeDailyMetrics(channels.map((channel, index) => snapshot(`2026-09-15T${String(index).padStart(2, "0")}:00:00.000Z`, channel, channel)));
    expect(Object.values(summary.channels)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(summary.campaigns).toBe(8);
  });
});
