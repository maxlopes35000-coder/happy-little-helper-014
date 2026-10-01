export type TikTokCampaignInput = {
  advertiserId: string;
  campaignName: string;
  objective: string;
  dailyBudgetCents?: number;
};

export type TikTokConnectionState = {
  connected: boolean;
  advertiserId?: string;
  error?: string;
};

export type TikTokMetricsPayload = {
  spend?: string | number | null | undefined;
  impressions?: string | number | null | undefined;
  clicks?: string | number | null | undefined;
  conversions?: string | number | null | undefined;
  conversionValue?: string | number | null | undefined;
};

export type TikTokObservedMetrics = {
  spendCents: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenueCents: number;
  sourceLabel: "OBSERVADO";
};

export type TikTokCampaignCommand = TikTokCampaignInput & {
  status: "PAUSED";
  sourceLabel: "OBSERVADO";
};

const VALID_OBJECTIVES = new Set([
  "CONVERSIONS",
  "TRAFFIC",
  "REACH",
  "VIDEO_VIEWS",
  "LEAD_GENERATION",
]);

function parseNonNegativeNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function parseCents(value: string | number | null | undefined): number {
  return Math.round(parseNonNegativeNumber(value) * 100);
}

export function validateTikTokCampaignInput(input: TikTokCampaignInput): string[] {
  const errors: string[] = [];

  if (!input.advertiserId.trim()) errors.push("O identificador do anunciante é obrigatório.");
  if (!input.campaignName.trim()) errors.push("O nome da campanha é obrigatório.");
  if (!VALID_OBJECTIVES.has(input.objective)) errors.push("O objetivo da campanha não é suportado.");

  if (input.dailyBudgetCents !== undefined && (!Number.isInteger(input.dailyBudgetCents) || input.dailyBudgetCents <= 0)) {
    errors.push("O orçamento diário deve ser um valor inteiro positivo em centavos.");
  }

  return errors;
}

export function buildTikTokCampaignCommand(input: TikTokCampaignInput): TikTokCampaignCommand {
  const errors = validateTikTokCampaignInput(input);
  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }

  return {
    ...input,
    status: "PAUSED",
    sourceLabel: "OBSERVADO",
  };
}

export function resolveTikTokConnectionState(params: {
  advertiserId?: string | null;
  accessTokenConfigured: boolean;
  providerError?: string | null;
}): TikTokConnectionState {
  if (params.providerError) {
    return {
      connected: false,
      error: params.providerError,
    };
  }

  if (!params.accessTokenConfigured || !params.advertiserId?.trim()) {
    return {
      connected: false,
      error: "Credenciais do TikTok Ads não configuradas.",
    };
  }

  return {
    connected: true,
    advertiserId: params.advertiserId,
  };
}

export function normalizeTikTokMetrics(payload: TikTokMetricsPayload): TikTokObservedMetrics {
  return {
    spendCents: parseCents(payload.spend),
    impressions: Math.round(parseNonNegativeNumber(payload.impressions)),
    clicks: Math.round(parseNonNegativeNumber(payload.clicks)),
    conversions: Math.round(parseNonNegativeNumber(payload.conversions)),
    revenueCents: parseCents(payload.conversionValue),
    sourceLabel: "OBSERVADO",
  };
}
