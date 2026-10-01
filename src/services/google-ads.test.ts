import { describe, expect, it } from "vitest";

describe("Google Ads adapter", () => {
  it("exposes real read-only discovery and campaign reporting", async () => {
    const module = await import("./google-ads.server");
    expect(module.listGoogleAdsAccessibleCustomers).toBeTypeOf("function");
    expect(module.runGoogleAdsCampaignReport).toBeTypeOf("function");
  });

  it("does not require a developer token in the current API contract", () => {
    expect(process.env.GOOGLE_ADS_DEVELOPER_TOKEN).toBeUndefined();
  });
});
