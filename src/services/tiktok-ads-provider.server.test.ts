import { afterEach, describe, expect, it, vi } from "vitest";
import { createTikTokAdsProvider, createTikTokAdsRuntimeProvider } from "./tiktok-ads-provider.server";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("TikTok Ads runtime provider", () => {
  it("cria a campanha e desativa explicitamente o estado inicial", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { campaign_id: "tt-campaign-1" }, code: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: {}, code: 0 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsRuntimeProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
      apiVersion: "v1.3",
    });

    const result = await provider.createCampaign({
      advertiserId: "advertiser-1",
      campaignName: "Ninja Traffic",
      objective: "TRAFFIC",
      dailyBudgetCents: 2500,
    });

    expect(result).toEqual({ id: "tt-campaign-1", status: "PAUSED" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/campaign/create/");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      advertiser_id: "advertiser-1",
      campaign_name: "Ninja Traffic",
      objective_type: "TRAFFIC",
      budget: 25,
    });
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/campaign/status/update/");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({
      advertiser_id: "advertiser-1",
      campaign_ids: ["tt-campaign-1"],
      operation_status: "DISABLE",
    });
  });

  it("pausa uma campanha e atualiza o orçamento em chamadas separadas", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: {}, code: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: {}, code: 0 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsRuntimeProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
    });

    const result = await provider.updateCampaign?.({
      campaignId: "tt-campaign-1",
      status: "PAUSED",
      dailyBudgetCents: 4000,
    });

    expect(result).toEqual({ id: "tt-campaign-1", status: "PAUSED" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      campaign_ids: ["tt-campaign-1"],
      operation_status: "DISABLE",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toMatchObject({
      campaign_id: "tt-campaign-1",
      budget: 40,
    });
  });

  it("normaliza métricas observadas do relatório do TikTok", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      code: 0,
      data: {
        list: [{
          dimensions: { campaign_id: "tt-campaign-1" },
          metrics: {
            spend: "12.50",
            impressions: "1000",
            clicks: "80",
            conversion: "4",
            complete_payment_value: "99.90",
          },
        }],
      },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsRuntimeProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
    });

    const result = await provider.fetchMetrics?.({
      advertiserId: "advertiser-1",
      campaignId: "tt-campaign-1",
    });

    expect(result).toEqual({
      spend: "12.50",
      impressions: "1000",
      clicks: "80",
      conversions: "4",
      conversionValue: "99.90",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      advertiser_id: "advertiser-1",
      data_level: "AUCTION_CAMPAIGN",
    });
  });

  it("bloqueia métricas quando o advertiser ID diverge da configuração", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsRuntimeProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
    });

    await expect(provider.fetchMetrics?.({
      advertiserId: "advertiser-2",
      campaignId: "tt-campaign-1",
    })).rejects.toThrow("TikTok Ads advertiser ID does not match the configured provider.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("agrega todas as páginas do relatório e usa pagamentos completos como fallback de conversão", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        code: 0,
        data: {
          list: [{
            dimensions: { campaign_id: "tt-campaign-1" },
            metrics: { spend: "10.00", impressions: "500", clicks: "20", total_complete_payment: "2" },
          }],
          page_info: { total_page: 2 },
        },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        code: 0,
        data: {
          list: [{
            dimensions: { campaign_id: "tt-campaign-1" },
            metrics: { spend: "5.50", impressions: "300", clicks: "10", conversion: "1", complete_payment_value: "25.00" },
          }],
          page_info: { total_page: 2 },
        },
      }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
    });

    const result = await provider.syncCampaignMetrics(new Date("2026-09-01T00:00:00.000Z"));

    expect(result).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get("page")).toBe("2");
    expect(result[0]).toMatchObject({ conversions: 2, revenueCents: 0 });
    expect(result[1]).toMatchObject({ conversions: 1, revenueCents: 2500 });
  });

  it("falha sem fabricar sucesso quando a API rejeita a desativação", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { campaign_id: "tt-campaign-1" }, code: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 401, message: "Permission denied" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createTikTokAdsRuntimeProvider({
      accessToken: "tiktok-token",
      advertiserId: "advertiser-1",
    });

    await expect(provider.createCampaign({
      advertiserId: "advertiser-1",
      campaignName: "Blocked Campaign",
      objective: "TRAFFIC",
    })).rejects.toThrow("Permission denied");
  });
});
