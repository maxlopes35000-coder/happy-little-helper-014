import { describe, expect, it } from "vitest";
import { buildMentorSystemPolicy, buildMentorToolDefinitions, createMentorInsight, mentorProviderReadiness, shouldNotifyProactively } from "./ninja-ai-mentor";

const metrics = { revenueCents: 10000, spendCents: 8000, profitCents: 2000, conversions: 0, trackedConversions: 0, clicks: 120, impressions: 4000, roas: 0.5, cpaCents: null };

describe("NINJA AI Mentor", () => {
  it("refuses operational recommendations without observed project data", () => {
    const insight = createMentorInsight({ metrics: null, evidence: "NOT_CONNECTED", demandValidated: false, offerMatches: 0, seoIndexed: null, mediaAmplifierState: "not_connected", sourceTimestamp: new Date().toISOString() });
    expect(insight.score).toBeNull();
    expect(insight.recommendations).toHaveLength(0);
  });

  it("creates concrete proactive recommendations only from observed evidence", () => {
    const insight = createMentorInsight({ metrics, evidence: "OBSERVED", demandValidated: true, offerMatches: 2, seoIndexed: false, mediaAmplifierState: "awaiting_approval", sourceTimestamp: new Date().toISOString() });
    expect(insight.score).toBeGreaterThanOrEqual(0);
    expect(insight.recommendations[0]?.priority).toBe("high");
    expect(insight.proactiveSignals.length).toBeGreaterThan(0);
    expect(shouldNotifyProactively(insight)).toBe(true);
    expect(insight.sources).toContain("daily_metrics");
  });

  it("exposes read-only tool contracts and provider readiness without secrets", () => {
    expect(buildMentorToolDefinitions().every((tool) => tool.readOnly)).toBe(true);
    expect(buildMentorSystemPolicy()).toContain("Nunca invente métricas");
    expect(mentorProviderReadiness({ OPENAI_API_KEY: "", ANTHROPIC_API_KEY: undefined })[0].state).toBe("not_connected");
  });
});
