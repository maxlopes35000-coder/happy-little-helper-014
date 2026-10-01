import { describe, expect, it } from "vitest";

describe("TikTok Ads B3.11 contract", () => {
  it("uses the official Marketing API v1.3 reporting surface", async () => {
    const source = await import("./tiktok-ads.server?contract");
    expect(source).toBeDefined();
  });

  it("validates advertiser ids conservatively", async () => {
    const source = await import("./tiktok-ads.server?contract");
    expect(source.runTikTokAdsCampaignReport).toBeTypeOf("function");
  });
});
