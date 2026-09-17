import { describe, expect, it } from "vitest";
import { AD_CHANNELS, normalizeAdMetrics, type CampaignMetricSnapshot, validateCampaignMetricSnapshot } from "./campaign-data-provider";
import { rankMarketOpportunities } from "./ninja-market-opportunity";

describe("Stage 7 Ads integrity", () => {
  it("covers every documented ad provider without inventing telemetry", () => {
    expect(AD_CHANNELS).toEqual(["meta", "google", "tiktok", "kwai", "pinterest", "snapchat", "linkedin", "microsoft"]);
  });

  it("normalizes only metrics supplied by the provider", () => {
    const snapshot: CampaignMetricSnapshot = {
      campaignId: "provider-campaign",
      providerCampaignId: "meta-123",
      channel: "meta",
      observedAt: "2026-09-16T12:00:00Z",
      spendCents: 10000,
      impressions: 10000,
      clicks: 250,
      conversions: 10,
      revenueCents: 30000,
      source: "connected-provider",
    };
    const metrics = normalizeAdMetrics(snapshot);
    expect(metrics.ctr).toBe(0.025);
    expect(metrics.cpcCents).toBe(40);
    expect(metrics.cpmCents).toBe(1000);
    expect(metrics.cpaCents).toBe(1000);
    expect(metrics.roas).toBe(3);
    expect(metrics.profitCents).toBe(20000);
  });

  it("keeps unavailable revenue-derived metrics unavailable", () => {
    const metrics = normalizeAdMetrics({ campaignId: "c1", channel: "google", observedAt: "2026-09-16T12:00:00Z", spendCents: 500, impressions: 0, clicks: 0, conversions: 0 });
    expect(metrics.roas).toBeNull();
    expect(metrics.profitCents).toBeNull();
    expect(metrics.cpcCents).toBeNull();
    expect(metrics.cpmCents).toBeNull();
    expect(metrics.cpaCents).toBeNull();
  });

  it("rejects malformed or negative provider metrics", () => {
    expect(validateCampaignMetricSnapshot({ campaignId: "", channel: "meta", observedAt: "bad", spendCents: 0, impressions: 0, clicks: 0, conversions: 0 })).toBe(false);
    expect(validateCampaignMetricSnapshot({ campaignId: "c1", channel: "meta", observedAt: "2026-09-16T12:00:00Z", spendCents: -1, impressions: 0, clicks: 0, conversions: 0 })).toBe(false);
  });

  it("does not allow estimated or demo market samples into operational ranking", () => {
    const ranked = rankMarketOpportunities([
      { id: "estimated", countryCode: "BR", region: "Brasil", heat: "very_high", demandSignal: "public estimate", productAngles: [], formats: [], evidenceStatus: "estimated" },
      { id: "demo", countryCode: "XX", region: "Demo", heat: "very_high", demandSignal: "sample", productAngles: [], formats: [], evidenceStatus: "demo" },
      { id: "observed", countryCode: "BR", region: "Brasil", heat: "high", demandSignal: "connected source", productAngles: [], formats: [], evidenceStatus: "observed" },
    ]);
    expect(ranked.map((item) => item.id)).toEqual(["observed"]);
  });
});
