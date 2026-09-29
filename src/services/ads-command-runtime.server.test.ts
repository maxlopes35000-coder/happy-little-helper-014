import { afterEach, describe, expect, it, vi } from "vitest";
import { createRemoteCampaign, updateRemoteCampaignBudget, updateRemoteCampaignStatus } from "./ads-command-runtime.server";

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

  it("fails closed when a provider returns an error", async () => {
    process.env.NINJA_META_ACCESS_TOKEN = "meta-token";
    process.env.NINJA_META_AD_ACCOUNT_ID = "123";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { message: "Permission denied" },
    }), { status: 403 })));

    await expect(updateRemoteCampaignStatus("meta", "campaign-1", true)).rejects.toThrow("Permission denied");
  });
});
