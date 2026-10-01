import { describe, expect, it } from "vitest";
import {
  buildTikTokCampaignCommand,
  normalizeTikTokMetrics,
  resolveTikTokConnectionState,
  validateTikTokCampaignInput,
} from "./tiktok-ads-contract";

describe("contrato TikTok Ads", () => {
  it("valida os campos mínimos da campanha", () => {
    expect(validateTikTokCampaignInput({
      advertiserId: "adv-123",
      campaignName: "Campanha de conversão",
      objective: "CONVERSIONS",
      dailyBudgetCents: 5000,
    })).toEqual([]);
  });

  it("rejeita campanha incompleta", () => {
    expect(validateTikTokCampaignInput({
      advertiserId: "",
      campaignName: "",
      objective: "OBJETIVO_INVALIDO",
      dailyBudgetCents: 0,
    })).toEqual([
      "O identificador do anunciante é obrigatório.",
      "O nome da campanha é obrigatório.",
      "O objetivo da campanha não é suportado.",
      "O orçamento diário deve ser um valor inteiro positivo em centavos.",
    ]);
  });

  it("mantém novas campanhas pausadas por segurança", () => {
    expect(buildTikTokCampaignCommand({
      advertiserId: "adv-123",
      campaignName: "Campanha inicial",
      objective: "TRAFFIC",
    })).toMatchObject({
      status: "PAUSED",
      sourceLabel: "OBSERVADO",
    });
  });

  it("não marca TikTok como conectado sem credenciais completas", () => {
    expect(resolveTikTokConnectionState({
      advertiserId: "adv-123",
      accessTokenConfigured: false,
    })).toEqual({
      connected: false,
      error: "Credenciais do TikTok Ads não configuradas.",
    });
  });

  it("preserva falha do provedor como estado desconectado", () => {
    expect(resolveTikTokConnectionState({
      advertiserId: "adv-123",
      accessTokenConfigured: true,
      providerError: "Token expirado.",
    })).toEqual({
      connected: false,
      error: "Token expirado.",
    });
  });

  it("normaliza métricas e receita observadas", () => {
    expect(normalizeTikTokMetrics({
      spend: "12.34",
      impressions: "1500",
      clicks: 87,
      conversions: "4",
      conversionValue: "98.5",
    })).toEqual({
      spendCents: 1234,
      impressions: 1500,
      clicks: 87,
      conversions: 4,
      revenueCents: 9850,
      sourceLabel: "OBSERVADO",
    });
  });

  it("não fabrica valores para payload inválido", () => {
    expect(normalizeTikTokMetrics({
      spend: "indisponível",
      impressions: -10,
      clicks: null,
      conversions: undefined,
      conversionValue: "não informado",
    })).toEqual({
      spendCents: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenueCents: 0,
      sourceLabel: "OBSERVADO",
    });
  });
});
