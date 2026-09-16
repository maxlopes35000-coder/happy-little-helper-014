import { describe, expect, it } from "vitest";
import { syncCampaignProviders, type CampaignDataProvider } from "./campaign-data-provider";
import { runNinjaStrategist } from "./ninja-ai-strategist";
import { calculateNinjaScore } from "./ninja-score";

describe("Stage 5 observed AI pipeline", () => {
  it("reads a persisted-shaped campaign snapshot, validates it, then feeds Strategist and Score", async () => {
    const persistedSnapshot = {
      campaignId: "stage5-controlled-campaign",
      providerCampaignId: "demo-persisted-001",
      channel: "meta" as const,
      observedAt: "2026-09-16T00:00:00.000Z",
      spendCents: 10000,
      impressions: 10000,
      clicks: 250,
      conversions: 10,
      revenueCents: 30000,
      source: "controlled-test-persistence",
    };

    const provider: CampaignDataProvider = {
      channel: "meta",
      async syncCampaignMetrics() {
        return [persistedSnapshot];
      },
    };

    const synced = await syncCampaignProviders([provider], new Date("2026-09-15T00:00:00.000Z"));
    expect(synced.snapshots).toHaveLength(1);
    expect(synced.rejectedSnapshots).toBe(0);
    expect(synced.providerHealth.meta).toBe("healthy");
    expect(synced.lastObservedAt.meta).toBe(persistedSnapshot.observedAt);

    const strategist = runNinjaStrategist({
      snapshots: synced.snapshots,
      disclosure: {
        kind: "OBSERVED DATA",
        source: persistedSnapshot.source!,
        timestamp: persistedSnapshot.observedAt,
      },
    });

    expect(strategist.status).toBe("ready");
    expect(strategist.disclosure.source).toBe("controlled-test-persistence");
    expect(strategist.insights.some((insight) => insight.kind === "opportunity")).toBe(true);
    expect(strategist.insights.every((insight) => insight.evidence.length > 0)).toBe(true);

    const score = calculateNinjaScore({
      revenueCents: persistedSnapshot.revenueCents!,
      spendCents: persistedSnapshot.spendCents,
      profitCents: persistedSnapshot.revenueCents! - persistedSnapshot.spendCents,
      conversions: persistedSnapshot.conversions,
      impressions: persistedSnapshot.impressions,
      clicks: persistedSnapshot.clicks,
      hasData: true,
    });

    expect(score.status).toBe("ready");
    expect(score.score).toBeGreaterThan(0);
    expect(score.factors).toHaveLength(5);
    expect(score.explanation).toContain("métricas observadas");
  });

  it("does not manufacture intelligence when persistence returns no rows", async () => {
    const provider: CampaignDataProvider = {
      channel: "meta",
      async syncCampaignMetrics() {
        return [];
      },
    };

    const synced = await syncCampaignProviders([provider], new Date("2026-09-15T00:00:00.000Z"));
    const strategist = runNinjaStrategist({ snapshots: synced.snapshots });
    const score = calculateNinjaScore({
      revenueCents: 0,
      spendCents: 0,
      profitCents: 0,
      conversions: 0,
      impressions: 0,
      clicks: 0,
      hasData: false,
    });

    expect(synced.snapshots).toEqual([]);
    expect(strategist.status).toBe("insufficient_data");
    expect(score.status).toBe("insufficient_data");
    expect(score.score).toBeNull();
  });
});
