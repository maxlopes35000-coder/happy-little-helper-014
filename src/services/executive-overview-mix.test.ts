import { describe, expect, it } from "vitest";
import { buildChannelMix, summarizeTrend, type ChannelPerformance } from "./executive-overview";

const ch = (channel: string, conversions: number): ChannelPerformance => ({ channel, campaigns: 1, spendCents: 1000, clicks: 0, conversions, revenueCents: 0 });

describe("channel mix", () => {
  it("returns no slices when no channel has conversions", () => {
    const mix = buildChannelMix([ch("Meta", 0), ch("Google", 0)]);
    expect(mix.slices).toEqual([]);
    expect(mix.leader).toBeNull();
  });
  it("computes shares from real conversions and picks the leader", () => {
    const mix = buildChannelMix([ch("Google", 25), ch("Meta", 75), ch("TikTok", 0)]);
    expect(mix.total).toBe(100);
    expect(mix.slices.map((s) => s.channel)).toEqual(["Meta", "Google"]);
    expect(mix.leader?.share).toBe(0.75);
  });
});

describe("trend summary", () => {
  it("counts only days with observed activity", () => {
    const s = summarizeTrend([
      { revenueCents: 0, spendCents: 0, conversions: 0 },
      { revenueCents: 5000, spendCents: 0, conversions: 1 },
      { revenueCents: 0, spendCents: 2000, conversions: 0 },
    ]);
    expect(s).toEqual({ days: 3, daysWithData: 2, revenueCents: 5000, spendCents: 2000, conversions: 1 });
  });
});
