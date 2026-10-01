import { describe, expect, it } from "vitest";
import { previewGoogleAdsMutation } from "./google-ads-operations.server";

describe("google ads operational guardrails",()=>{
  it("requires a campaign name for creation",async()=>{
    await expect(previewGoogleAdsMutation({connectionId:"00000000-0000-0000-0000-000000000000",projectId:"00000000-0000-0000-0000-000000000000",userId:"00000000-0000-0000-0000-000000000000",customerId:"1234567890",action:"create_campaign",dailyBudget:10})).rejects.toThrow("campaign_name_required");
  });
  it("rejects malformed customer ids before any provider call",async()=>{
    await expect(previewGoogleAdsMutation({connectionId:"00000000-0000-0000-0000-000000000000",projectId:"00000000-0000-0000-0000-000000000000",userId:"00000000-0000-0000-0000-000000000000",customerId:"bad",action:"set_status",campaignId:"1"})).rejects.toThrow("google_ads_customer_id_invalid");
  });
  it("blocks execute without confirmation",async()=>{
    const {executeGoogleAdsMutation}=await import("./google-ads-operations.server");
    await expect(executeGoogleAdsMutation({connectionId:"00000000-0000-0000-0000-000000000000",projectId:"00000000-0000-0000-0000-000000000000",userId:"00000000-0000-0000-0000-000000000000",customerId:"1234567890",action:"set_status",campaignId:"1"})).rejects.toThrow("confirmation_required");
  });
});
