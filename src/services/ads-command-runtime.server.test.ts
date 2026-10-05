import { afterEach, describe, expect, it, vi } from "vitest";
import { assertProviderOperational, createRemoteCampaign, updateRemoteCampaignBudget, updateRemoteCampaignStatus } from "./ads-command-runtime.server";

const originalEnv = { ...process.env };

afterEach(() => {
  vi.unstubAllGlobals();
  process.env = { ...originalEnv };
});

describe("ads command runtime", () => {
  it("creates Meta campaigns paused with normalized budget units", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_AD_ACCOUNT_ID = "act_123";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "meta-campaign-1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await createRemoteCampaign({
      channel: "meta",
      projectId: "project-1",
      name: "Ninja Sales",
      dailyBudgetCents: 2500,
      objective: "OUTCOME_SALES",
    });

    expect(result.providerCampaignId).toBe("meta-campaign-1");
    const [, init] = fetchMock.mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      name: "Ninja Sales",
      objective: "OUTCOME_SALES",
      status: "PAUSED",
      daily_budget: 2500,
    });
  });

  it("builds a complete paused Google Search hierarchy in one mutate request", async () => {
    process.env.NINJA_GOOGLE_ADS_ACCESS_TOKEN = "google-token";
    process.env.NINJA_GOOGLE_ADS_DEVELOPER_TOKEN = "developer-token";
    process.env.NINJA_GOOGLE_ADS_CUSTOMER_ID = "123-456-7890";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      results: [
        { resourceName: "customers/1234567890/campaignBudgets/1" },
        { resourceName: "customers/1234567890/campaigns/2" },
        { resourceName: "customers/1234567890/adGroups/3" },
        { resourceName: "customers/1234567890/ads/4" },
        { resourceName: "customers/1234567890/adGroupCriteria/5" },
        { resourceName: "customers/1234567890/adGroupCriteria/6" },
      ],
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await createRemoteCampaign({
      channel: "google",
      projectId: "project-1",
      name: "Ninja Search",
      dailyBudgetCents: 5000,
      landingPageUrl: "https://ninja.example/oferta",
      keywords: ["curso marketing", "marketing digital"],
      headlines: ["Marketing Digital", "Aprenda Marketing", "Ninja ProMax"],
      descriptions: ["Aprenda marketing digital.", "Estruture sua operação com dados."],
    });

    expect(result.providerCampaignId).toBe("2");
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    const ops = body.mutateOperations;
    expect(ops).toHaveLength(6);
    expect(ops[1].create.status).toBe("PAUSED");
    expect(ops[1].create.advertisingChannelType).toBe("SEARCH");
    expect(ops[2].create.campaign).toBe("customers/-1/campaigns/1");
    expect(ops[3].create.ad.finalUrls).toEqual(["https://ninja.example/oferta"]);
    expect(ops[3].create.status).toBe("PAUSED");
    expect(ops[4].create.keyword.text).toBe("curso marketing");
    expect(ops[5].create.keyword.text).toBe("marketing digital");
  });

  it("rejects incomplete Google campaign inputs before external mutation", async () => {
    process.env.NINJA_GOOGLE_ADS_ACCESS_TOKEN = "google-token";
    process.env.NINJA_GOOGLE_ADS_DEVELOPER_TOKEN = "developer-token";
    process.env.NINJA_GOOGLE_ADS_CUSTOMER_ID = "1234567890";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(createRemoteCampaign({
      channel: "google",
      projectId: "project-1",
      name: "Incomplete",
      dailyBudgetCents: 5000,
    })).rejects.toThrow("google_landing_page_required");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("updates Meta status and budget through the same configured API version", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_GRAPH_API_VERSION = "v23.0";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await updateRemoteCampaignStatus("meta", "campaign-1", false);
    await updateRemoteCampaignBudget("meta", "campaign-1", 4000);

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/v23.0/campaign-1");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/v23.0/campaign-1");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ status: "PAUSED" });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({ daily_budget: 4000 });
  });

  it("updates Google status and budget only through the configured customer", async () => {
    process.env.NINJA_GOOGLE_ADS_ACCESS_TOKEN = "google-token";
    process.env.NINJA_GOOGLE_ADS_DEVELOPER_TOKEN = "developer-token";
    process.env.NINJA_GOOGLE_ADS_CUSTOMER_ID = "123-456-7890";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [{ campaign: { status: "PAUSED" } }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [{ campaign: { campaignBudget: "customers/1234567890/campaignBudgets/9" } }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [{}] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await updateRemoteCampaignStatus("google", "123", false);
    await updateRemoteCampaignBudget("google", "123", 4000);

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/customers/1234567890/campaigns:mutate");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).mutateOperations[0].update.status).toBe("PAUSED");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/customers/1234567890/googleAds:searchStream");
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("/customers/1234567890/campaignBudgets:mutate");
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body)).operations[0].update.amountMicros).toBe(40000000);
  });

  it("updates TikTok status and budget with the configured advertiser", async () => {
    process.env.NINJA_TIKTOK_ACCESS_TOKEN = "tiktok-token";
    process.env.NINJA_TIKTOK_ADVERTISER_ID = "advertiser-1";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 0, data: {} }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 0, data: {} }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await updateRemoteCampaignStatus("tiktok", "tt-campaign-1", false);
    await updateRemoteCampaignBudget("tiktok", "tt-campaign-1", 4000);

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/campaign/status/update/");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ advertiser_id: "advertiser-1", campaign_ids: ["tt-campaign-1"], operation_status: "DISABLE" });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({ advertiser_id: "advertiser-1", campaign_id: "tt-campaign-1", budget: 40 });
  });

  it("fails closed when a provider returns an error", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_AD_ACCOUNT_ID = "123";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { message: "Permission denied" },
    }), { status: 403 })));

    await expect(updateRemoteCampaignStatus("meta", "campaign-1", true)).rejects.toThrow("Permission denied");
  });

  it("blocks provider execution when credentials are missing", async () => {
    delete process.env.NINJA_META_ACCESS_TOKEN;
    delete process.env.NINJA_META_AD_ACCOUNT_ID;
    await expect(assertProviderOperational("meta")).rejects.toThrow("provider_not_configured:meta");
  });

  it("blocks provider execution when the real readiness probe fails", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_AD_ACCOUNT_ID = "act_123";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { message: "Permission denied" },
    }), { status: 403 })));

    await expect(assertProviderOperational("meta")).rejects.toThrow("provider_not_ready:Permission denied");
  });

  it("allows provider execution only after the readiness probe succeeds", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_AD_ACCOUNT_ID = "act_123";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "act_123", name: "Ninja" }), { status: 200 })));

    await expect(assertProviderOperational("meta")).resolves.toMatchObject({
      channel: "meta",
      configured: true,
      connected: true,
    });
  });
});
