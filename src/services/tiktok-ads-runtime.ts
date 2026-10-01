import {
  buildTikTokCampaignCommand,
  normalizeTikTokMetrics,
  type TikTokCampaignCommand,
  type TikTokCampaignInput,
  type TikTokMetricsPayload,
  type TikTokObservedMetrics,
} from "./tiktok-ads-contract";

export type TikTokProviderCampaign = {
  id: string;
  status?: string;
};

export type TikTokProvider = {
  createCampaign: (command: TikTokCampaignCommand) => Promise<TikTokProviderCampaign>;
  updateCampaign?: (params: {
    campaignId: string;
    status?: "PAUSED";
    dailyBudgetCents?: number;
  }) => Promise<TikTokProviderCampaign>;
  fetchMetrics?: (params: {
    advertiserId: string;
    campaignId?: string;
  }) => Promise<TikTokMetricsPayload>;
};

export type TikTokAuditEvent = {
  action: "CREATE_CAMPAIGN" | "UPDATE_CAMPAIGN" | "SYNC_METRICS";
  advertiserId: string;
  campaignId?: string;
  status: "PAUSED" | "OBSERVED" | "FAILED";
  detail?: string;
};

export type TikTokRuntime = {
  createCampaign: (input: TikTokCampaignInput) => Promise<{
    campaign: TikTokProviderCampaign;
    command: TikTokCampaignCommand;
  }>;
  pauseCampaign: (params: {
    advertiserId: string;
    campaignId: string;
    dailyBudgetCents?: number;
  }) => Promise<TikTokProviderCampaign>;
  syncMetrics: (params: {
    advertiserId: string;
    campaignId?: string;
  }) => Promise<TikTokObservedMetrics>;
};

export function createTikTokRuntime(params: {
  provider: TikTokProvider;
  onAudit?: (event: TikTokAuditEvent) => void;
}): TikTokRuntime {
  const audit = params.onAudit ?? (() => undefined);

  return {
    async createCampaign(input) {
      const command = buildTikTokCampaignCommand(input);
      try {
        const campaign = await params.provider.createCampaign(command);
        if (!campaign.id.trim()) {
          throw new Error("O TikTok Ads não retornou o identificador da campanha.");
        }

        audit({
          action: "CREATE_CAMPAIGN",
          advertiserId: command.advertiserId,
          campaignId: campaign.id,
          status: "PAUSED",
        });

        return { campaign, command };
      } catch (error) {
        audit({
          action: "CREATE_CAMPAIGN",
          advertiserId: command.advertiserId,
          status: "FAILED",
          detail: error instanceof Error ? error.message : "Falha desconhecida no provider TikTok Ads.",
        });
        throw error;
      }
    },

    async pauseCampaign({ advertiserId, campaignId, dailyBudgetCents }) {
      if (!advertiserId.trim()) throw new Error("O identificador do anunciante é obrigatório.");
      if (!campaignId.trim()) throw new Error("O identificador da campanha é obrigatório.");
      if (!params.provider.updateCampaign) throw new Error("O provider TikTok Ads não oferece atualização de campanha.");

      try {
        const campaign = await params.provider.updateCampaign({
          campaignId,
          status: "PAUSED",
          ...(dailyBudgetCents === undefined ? {} : { dailyBudgetCents }),
        });

        audit({
          action: "UPDATE_CAMPAIGN",
          advertiserId,
          campaignId,
          status: "PAUSED",
        });

        return campaign;
      } catch (error) {
        audit({
          action: "UPDATE_CAMPAIGN",
          advertiserId,
          campaignId,
          status: "FAILED",
          detail: error instanceof Error ? error.message : "Falha desconhecida no provider TikTok Ads.",
        });
        throw error;
      }
    },

    async syncMetrics({ advertiserId, campaignId }) {
      if (!advertiserId.trim()) throw new Error("O identificador do anunciante é obrigatório.");
      if (!params.provider.fetchMetrics) throw new Error("O provider TikTok Ads não oferece sincronização de métricas.");

      try {
        const payload = await params.provider.fetchMetrics({
          advertiserId,
          ...(campaignId === undefined ? {} : { campaignId }),
        });
        const metrics = normalizeTikTokMetrics(payload);

        audit({
          action: "SYNC_METRICS",
          advertiserId,
          ...(campaignId === undefined ? {} : { campaignId }),
          status: "OBSERVED",
        });

        return metrics;
      } catch (error) {
        audit({
          action: "SYNC_METRICS",
          advertiserId,
          ...(campaignId === undefined ? {} : { campaignId }),
          status: "FAILED",
          detail: error instanceof Error ? error.message : "Falha desconhecida no provider TikTok Ads.",
        });
        throw error;
      }
    },
  };
}
