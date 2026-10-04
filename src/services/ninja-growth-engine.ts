export type AutomationChannel = "email" | "sms" | "whatsapp" | "system";
export type ConsentState = { emailOptInAt?: string | null; smsOptInAt?: string | null; whatsappOptInAt?: string | null };

export function hasChannelConsent(channel: AutomationChannel, consent: ConsentState): boolean {
  if (channel === "email") return Boolean(consent.emailOptInAt);
  if (channel === "sms") return Boolean(consent.smsOptInAt);
  if (channel === "whatsapp") return Boolean(consent.whatsappOptInAt);
  return true;
}

export type AutomationSafety = {
  requiresHumanConfirmation: boolean;
  confirmationType?: "money" | "bulk_message";
  blockedReason?: string;
};

export function assessAutomationSafety(input: {
  channel?: AutomationChannel;
  isMessage: boolean;
  isBulk: boolean;
  spendsMoney: boolean;
  consent?: ConsentState;
  humanConfirmed: boolean;
}): AutomationSafety {
  if (input.isMessage && input.channel && !hasChannelConsent(input.channel, input.consent ?? {})) {
    return { requiresHumanConfirmation: false, blockedReason: "consent_required" };
  }
  if (input.spendsMoney && !input.humanConfirmed) {
    return { requiresHumanConfirmation: true, confirmationType: "money", blockedReason: "human_confirmation_required" };
  }
  if (input.isBulk && input.isMessage && !input.humanConfirmed) {
    return { requiresHumanConfirmation: true, confirmationType: "bulk_message", blockedReason: "human_confirmation_required" };
  }
  return { requiresHumanConfirmation: false };
}

export type FunnelStage = { id: string; label: string; order: number };
export function getLeadFunnelStage(stage: string, stages: FunnelStage[]) {
  return stages.find((item) => item.id === stage) ?? null;
}

export type ExperimentVariantResult = { sampleSize: number; conversions: number };
export function evaluateExperimentWinner(a: ExperimentVariantResult, b: ExperimentVariantResult, minSamplePerVariant = 100) {
  if (a.sampleSize < minSamplePerVariant || b.sampleSize < minSamplePerVariant) {
    return { winner: null as const, reason: "amostra_insuficiente" as const };
  }
  if (a.sampleSize <= 0 || b.sampleSize <= 0) return { winner: null as const, reason: "amostra_insuficiente" as const };
  const rateA = a.conversions / a.sampleSize;
  const rateB = b.conversions / b.sampleSize;
  const pooled = (a.conversions + b.conversions) / (a.sampleSize + b.sampleSize);
  const se = Math.sqrt(Math.max(pooled * (1 - pooled) * (1 / a.sampleSize + 1 / b.sampleSize), 0));
  if (se === 0) return { winner: null as const, reason: "sem_variacao_estatistica" as const };
  const z = Math.abs(rateA - rateB) / se;
  const significant = z >= 1.96;
  if (!significant) return { winner: null as const, reason: "sem_significancia" as const };
  return { winner: rateA > rateB ? ("A" as const) : ("B" as const), reason: "diferenca_estatisticamente_significativa" as const };
}

export function automationActionNeedsConsent(actionType: string, channel?: AutomationChannel) {
  return (actionType === "send_message" || actionType === "send_email") && Boolean(channel && channel !== "system");
}
