export type AmplifierChannel = "google" | "microsoft" | "meta" | "taboola" | "outbrain" | "tiktok";
export type AmplifierState = "draft" | "awaiting_approval" | "approved" | "active" | "paused_ceiling" | "blocked";
export type AmplifierEvidence = "OBSERVED" | "ESTIMATED" | "DEMO";

export type AmplifierPlan = {
  id: string;
  channel: AmplifierChannel;
  budgetCents: number;
  spendingCeilingCents: number;
  targetSales: number;
  windowDays: number;
  state: AmplifierState;
  evidence: AmplifierEvidence;
  cpaCents: number | null;
  reason: string;
};

export function createAmplifierPlan(input: { id: string; channel: AmplifierChannel; budgetCents: number; spendingCeilingCents: number; targetSales: number; windowDays: number; evidence: AmplifierEvidence }): AmplifierPlan {
  if (!input.id.trim() || !Number.isInteger(input.budgetCents) || input.budgetCents < 0 || !Number.isInteger(input.spendingCeilingCents) || input.spendingCeilingCents < input.budgetCents || input.targetSales < 1 || input.windowDays < 1) throw new Error("Invalid amplifier plan");
  return { ...input, state: "awaiting_approval", cpaCents: null, reason: "Aprovação explícita do usuário é obrigatória antes de qualquer gasto." };
}

export function approveAmplifierPlan(plan: AmplifierPlan): AmplifierPlan {
  if (plan.state !== "awaiting_approval") throw new Error("Only awaiting_approval plans can be approved");
  return { ...plan, state: "approved", reason: "Plano aprovado; nenhuma despesa foi executada até a chamada do provedor oficial." };
}

export function activateAmplifierPlan(plan: AmplifierPlan): AmplifierPlan {
  if (plan.state !== "approved") throw new Error("Plan must be approved before activation");
  if (plan.evidence !== "OBSERVED") throw new Error("Only observed plans can be activated");
  return { ...plan, state: "active", reason: "Campanha autorizada para execução via provedor oficial." };
}

export function recordObservedSpend(plan: AmplifierPlan, spendCents: number): AmplifierPlan {
  if (!Number.isInteger(spendCents) || spendCents < 0) throw new Error("Invalid spend");
  if (spendCents >= plan.spendingCeilingCents) return { ...plan, state: "paused_ceiling", reason: "Teto de gasto atingido; campanha deve ser PAUSED no provedor oficial." };
  return { ...plan, reason: "Gasto observado abaixo do teto configurado." };
}

export function calculateObservedCpa(spendCents: number, sales: number): number | null {
  if (!Number.isFinite(spendCents) || spendCents < 0 || !Number.isInteger(sales) || sales < 0) throw new Error("Invalid observed metrics");
  return sales > 0 ? Math.round(spendCents / sales) : null;
}

export function shouldReallocate(plan: AmplifierPlan, observedSpendCents: number, observedSales: number, minimumSales: number): boolean {
  if (plan.state !== "active" || plan.evidence !== "OBSERVED" || observedSpendCents >= plan.spendingCeilingCents || observedSales < minimumSales) return false;
  return calculateObservedCpa(observedSpendCents, observedSales) !== null;
}

export function requireExplicitApproval(plan: AmplifierPlan): boolean {
  return plan.state === "awaiting_approval";
}
