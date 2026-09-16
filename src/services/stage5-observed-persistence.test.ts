import { describe, expect, it } from "vitest";
import type { CampaignMetricSnapshot } from "./campaign-data-provider";
import { persistCampaignMetrics, type DailyMetricRow, type DailyMetricStore } from "./daily-metrics-persistence";
import { runNinjaStrategist } from "./ninja-ai-strategist";
import { calculateNinjaScore } from "./ninja-score";
import { commandCenterService } from "./command-center-service";

class TestMetricStore implements DailyMetricStore {
  private readonly rows = new Map<string, DailyMetricRow>();

  async upsert(row: DailyMetricRow) {
    this.rows.set(`${row.projectId}:${row.campaignId}:${row.observedAt}`, row);
  }

  async read(projectId: string): Promise<CampaignMetricSnapshot[]> {
    return [...this.rows.values()]
      .filter((row) => row.projectId === projectId)
      .map(({ projectId: _projectId, ...snapshot }) => snapshot);
  }
}

describe("Stage 5 persisted observed pipeline", () => {
  it("persists, reads, calculates Strategist + Score, then presents OBSERVED DATA", async () => {
    const projectId = "stage5-controlled-project";
    const store = new TestMetricStore();
    const snapshot: CampaignMetricSnapshot = {
      campaignId: "stage5-controlled-campaign",
      providerCampaignId: "controlled-001",
      channel: "meta",
      observedAt: "2026-09-16T00:00:00.000Z",
      spendCents: 10000,
      impressions: 10000,
      clicks: 250,
      conversions: 10,
      revenueCents: 30000,
      source: "controlled-test-persistence",
    };

    const write = await persistCampaignMetrics(store, projectId, [snapshot]);
    expect(write).toEqual({ persisted: 1, failed: 0 });

    const persisted = await store.read(projectId);
    expect(persisted).toEqual([snapshot]);

    const strategist = runNinjaStrategist({
      snapshots: persisted,
      disclosure: { kind: "OBSERVED DATA", source: snapshot.source!, timestamp: snapshot.observedAt },
    });
    expect(strategist.status).toBe("ready");
    expect(strategist.insights.length).toBeGreaterThan(0);
    expect(strategist.insights.every((insight) => insight.evidence.length > 0)).toBe(true);

    const score = calculateNinjaScore({
      revenueCents: snapshot.revenueCents!,
      spendCents: snapshot.spendCents,
      profitCents: snapshot.revenueCents! - snapshot.spendCents,
      conversions: snapshot.conversions,
      impressions: snapshot.impressions,
      clicks: snapshot.clicks,
      hasData: persisted.length > 0,
    });
    expect(score.status).toBe("ready");
    expect(score.score).not.toBeNull();

    const metrics = commandCenterService.getMetrics("empty", {
      revenueCents: snapshot.revenueCents!,
      conversions: snapshot.conversions,
      profitCents: snapshot.revenueCents! - snapshot.spendCents,
      spendCents: snapshot.spendCents,
      impressions: snapshot.impressions,
      clicks: snapshot.clicks,
      hasData: true,
      observedAt: snapshot.observedAt,
    });
    expect(metrics.every((metric) => metric.disclosure?.kind === "OBSERVED DATA")).toBe(true);
    expect(metrics.find((metric) => metric.id === "ninja_score")?.value).toBe(`${score.score}/100`);
  });

  it("keeps empty persistence from manufacturing intelligence", async () => {
    const store = new TestMetricStore();
    const persisted = await store.read("missing-project");
    const strategist = runNinjaStrategist({ snapshots: persisted });
    const score = calculateNinjaScore({
      revenueCents: 0,
      spendCents: 0,
      profitCents: 0,
      conversions: 0,
      impressions: 0,
      clicks: 0,
      hasData: persisted.length > 0,
    });

    expect(persisted).toEqual([]);
    expect(strategist.status).toBe("insufficient_data");
    expect(score.status).toBe("insufficient_data");
    expect(score.score).toBeNull();
  });
});
