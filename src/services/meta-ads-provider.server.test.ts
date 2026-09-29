import { describe, expect, it, vi } from "vitest";

import { createMetaAdsProvider } from "./meta-ads-provider.server";

describe("meta ads provider", () => {
  it("maps campaign insights into normalized daily metrics including purchase revenue", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      data: [{
        campaign_id: "123",
        date_start: "2026-09-29",
        spend: "12.34",
        impressions: "1000",
        clicks: "25",
        actions: [
          { action_type: "purchase", value: "2" },
          { action_type: "lead", value: "3" },
          { action_type: "link_click", value: "99" },
        ],
        action_values: [
          { action_type: "purchase", value: "87.65" },
          { action_type: "lead", value: "999" },
        ],
      }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createMetaAdsProvider({ accessToken: "test-token", adAccountId: "act_999", graphApiVersion: "v23.0" });
    const rows = await provider.syncCampaignMetrics(new Date("2026-09-29T00:00:00.000Z"));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      campaignId: "123",
      providerCampaignId: "123",
      channel: "meta",
      spendCents: 1234,
      impressions: 1000,
      clicks: 25,
      conversions: 5,
      revenueCents: 8765,
      source: "meta-marketing-api",
    });

    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain("/v23.0/act_999/insights");
    expect(url).toContain("level=campaign");
    expect(url).toContain("fields=campaign_id%2Cdate_start%2Cspend%2Cimpressions%2Cclicks%2Cactions%2Caction_values");
    expect(url).toContain("access_token=test-token");
    vi.unstubAllGlobals();
  });

  it("normalizes account ids without duplicating act_ prefix", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "999", name: "Ninja" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const provider = createMetaAdsProvider({ accessToken: "token", adAccountId: "act_999", graphApiVersion: "v23.0" });
    await expect(provider.readiness()).resolves.toEqual({ channel: "meta", configured: true, connected: true });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/v23.0/act_999");
    vi.unstubAllGlobals();
  });

  it("reports provider authorization failures without claiming connection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { message: "Invalid OAuth access token" },
    }), { status: 401 })));
    const provider = createMetaAdsProvider({ accessToken: "bad-token", adAccountId: "999", graphApiVersion: "v23.0" });
    await expect(provider.readiness()).resolves.toEqual({
      channel: "meta",
      configured: true,
      connected: false,
      lastError: "Invalid OAuth access token",
    });
    vi.unstubAllGlobals();
  });
});
