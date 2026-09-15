import { describe, expect, it } from "vitest";
import { summarizeDailyMetrics } from "./daily-metrics-summary";

describe("summarizeDailyMetrics", () => {
  it("aggregates Meta and Google snapshots exactly", () => {
    const result = summarizeDailyMetrics([
      { campaignId: "m1", channel: "meta", observedAt: "2026-09-14T23:59:59.000Z", spendCents: 1200, impressions: 1000, clicks: 40, conversions: 3, revenueCents: 5000 },
      { campaignId: "g1", channel: "google", observedAt: "2026-09-14T23:59:59.000Z", spendCents: 800, impressions: 500, clicks: 25, conversions: 2, revenueCents: 3000 },
      { campaignId: "m1", channel: "meta", observedAt: "2026-09-13T23:59:59.000Z", spendCents: 1000, impressions: 900, clicks: 35, conversions: 2 },
    ]);

    expect(result).toEqual({
      spendCents: 3000,
      impressions: 2400,
      clicks: 100,
      conversions: 7,
      revenueCents: 8000,
      channels: { meta: 2, google: 1 },
      campaigns: 2,
      days: 2,
    });
  });
});
