import { describe, expect, it } from "vitest";

describe("Meta Ads adapter", () => {
  it("exposes real account discovery and campaign reporting", async () => {
    const module = await import("./meta-ads.server");
    expect(module.listMetaAdAccounts).toBeTypeOf("function");
    expect(module.runMetaAdsCampaignReport).toBeTypeOf("function");
  });
});
