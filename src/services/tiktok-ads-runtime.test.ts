import { describe, expect, it, vi } from "vitest";
import { createTikTokRuntime } from "./tiktok-ads-runtime";

describe("runtime TikTok Ads", () => {
  it("cria campanha e preserva o estado pausado", async () => {
    const createCampaign = vi.fn().mockResolvedValue({ id: "campaign-123", status: "PAUSED" });
    const runtime = createTikTokRuntime({ provider: { createCampaign } });

    const result = await runtime.createCampaign({
      advertiserId: "adv-123",
      campaignName: "Campanha inicial",
      objective: "CONVERSIONS",
      dailyBudgetCents: 5000,
    });

    expect(createCampaign).toHaveBeenCalledWith(expect.objectContaining({
      status: "PAUSED",
      sourceLabel: "OBSERVADO",
    }));
    expect(result.campaign.id).toBe("campaign-123");
  });

  it("registra auditoria quando o provider falha", async () => {
    const onAudit = vi.fn();
    const runtime = createTikTokRuntime({
      provider: {
        createCampaign: vi.fn().mockRejectedValue(new Error("Token expirado.")),
      },
      onAudit,
    });

    await expect(runtime.createCampaign({
      advertiserId: "adv-123",
      campaignName: "Campanha",
      objective: "TRAFFIC",
    })).rejects.toThrow("Token expirado.");

    expect(onAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: "CREATE_CAMPAIGN",
      status: "FAILED",
      detail: "Token expirado.",
    }));
  });

  it("força pausa ao atualizar uma campanha", async () => {
    const updateCampaign = vi.fn().mockResolvedValue({ id: "campaign-123", status: "PAUSED" });
    const runtime = createTikTokRuntime({
      provider: {
        createCampaign: vi.fn(),
        updateCampaign,
      },
    });

    await runtime.pauseCampaign({
      advertiserId: "adv-123",
      campaignId: "campaign-123",
      dailyBudgetCents: 7500,
    });

    expect(updateCampaign).toHaveBeenCalledWith({
      campaignId: "campaign-123",
      status: "PAUSED",
      dailyBudgetCents: 7500,
    });
  });

  it("normaliza apenas métricas retornadas pelo provider", async () => {
    const onAudit = vi.fn();
    const runtime = createTikTokRuntime({
      provider: {
        createCampaign: vi.fn(),
        fetchMetrics: vi.fn().mockResolvedValue({
          spend: "10.50",
          impressions: "1000",
          clicks: "45",
          conversions: "3",
          conversionValue: "80",
        }),
      },
      onAudit,
    });

    await expect(runtime.syncMetrics({
      advertiserId: "adv-123",
      campaignId: "campaign-123",
    })).resolves.toEqual({
      spendCents: 1050,
      impressions: 1000,
      clicks: 45,
      conversions: 3,
      revenueCents: 8000,
      sourceLabel: "OBSERVADO",
    });

    expect(onAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: "SYNC_METRICS",
      status: "OBSERVED",
    }));
  });

  it("falha de forma explícita quando a sincronização não está disponível", async () => {
    const runtime = createTikTokRuntime({
      provider: { createCampaign: vi.fn() },
    });

    await expect(runtime.syncMetrics({ advertiserId: "adv-123" })).rejects.toThrow(
      "O provider TikTok Ads não oferece sincronização de métricas.",
    );
  });
});
