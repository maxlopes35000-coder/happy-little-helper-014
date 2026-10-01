import { describe, expect, it } from "vitest";
import { listTikTokAdvertisers, runTikTokAdsCampaignReport } from "./tiktok-ads.server";

describe("TikTok Ads B3.11 contract", () => {
  it("exports advertiser discovery and campaign reporting adapters", () => {
    expect(listTikTokAdvertisers).toBeTypeOf("function");
    expect(runTikTokAdsCampaignReport).toBeTypeOf("function");
  });

  it("does not accept a malformed advertiser id before provider access", async () => {
    await expect(runTikTokAdsCampaignReport({
      connectionId: "test",
      projectId: "test",
      userId: "test",
      advertiserId: "abc",
    })).rejects.toThrow("invalid_tiktok_advertiser_id");
  });
});
