import { describe, expect, it } from "vitest";
import { previewMediaOperation, executeMediaOperation } from "./meta-tiktok-operations.server";

describe("meta/tiktok media operations",()=>{
  const base={connectionId:"00000000-0000-0000-0000-000000000000",projectId:"00000000-0000-0000-0000-000000000000",userId:"00000000-0000-0000-0000-000000000000",accountId:"1234567890",campaignId:"123"};
  it("requires confirmation before external mutation",async()=>{
    await expect(executeMediaOperation({...base,provider:"meta-ads",action:"set_status"})).rejects.toThrow("confirmation_required");
  });
  it("rejects invalid TikTok advertiser ids before provider call",async()=>{
    await expect(previewMediaOperation({...base,provider:"tiktok-ads",accountId:"bad",action:"set_status"})).rejects.toThrow("invalid_tiktok_advertiser_id");
  });
});
