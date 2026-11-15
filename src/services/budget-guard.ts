/**
 * Orçamento e teto (pure). Compares each campaign's recorded budget/spend with its saved guardrail.
 * Daily spend is not stored, so the daily cap is only compared with the daily budget; the total cap with total spend.
 */
export type GuardCampaign = { id: string; name: string | null; channel: string | null; status: string | null; spend_cents: number | null; daily_budget_cents: number | null; data_kind: string | null };
export type GuardRule = { campaign_id: string; max_daily_budget_cents: number | null; max_total_spend_cents: number | null; auto_pause_on_limit: boolean; updated_at: string };
export type GuardState = "sem_teto" | "orcamento_acima" | "atingido" | "perto" | "dentro";
export type GuardRow = { campaign: GuardCampaign; rule: GuardRule | null; state: GuardState; usedPercent: number | null; isDemo: boolean; message: string };

export const NEAR_LIMIT_PERCENT = 80;

const num = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function evaluateGuard(c: GuardCampaign, rule: GuardRule | null): GuardRow {
  const isDemo = (c.data_kind ?? "OBSERVED") === "DEMO";
  const budget = num(c.daily_budget_cents);
  const spend = num(c.spend_cents);
  if (!rule || (num(rule.max_daily_budget_cents) === null && num(rule.max_total_spend_cents) === null)) {
    return { campaign: c, rule, state: "sem_teto", usedPercent: null, isDemo, message: "Sem teto salvo: nenhum limite conferido para esta campanha." };
  }
  const dailyCap = num(rule.max_daily_budget_cents);
  const totalCap = num(rule.max_total_spend_cents);
  const usedPercent = totalCap && totalCap > 0 && spend !== null ? Math.round((spend / totalCap) * 100) : null;
  if (totalCap !== null && spend !== null && spend >= totalCap) {
    return { campaign: c, rule, state: "atingido", usedPercent, isDemo, message: "Gasto registrado chegou ao teto total. A campanha deve ser pausada na plataforma." };
  }
  if (dailyCap !== null && budget !== null && budget > dailyCap) {
    return { campaign: c, rule, state: "orcamento_acima", usedPercent, isDemo, message: "Orçamento diário registrado está acima do teto diário salvo." };
  }
  if (usedPercent !== null && usedPercent >= NEAR_LIMIT_PERCENT) {
    return { campaign: c, rule, state: "perto", usedPercent, isDemo, message: `Gasto registrado em ${usedPercent}% do teto total.` };
  }
  return { campaign: c, rule, state: "dentro", usedPercent, isDemo, message: "Dentro dos limites salvos." };
}

export function buildGuardRows(campaigns: GuardCampaign[], rules: GuardRule[]): GuardRow[] {
  const byId = new Map(rules.map((r) => [r.campaign_id, r]));
  const order: Record<GuardState, number> = { atingido: 0, orcamento_acima: 1, perto: 2, sem_teto: 3, dentro: 4 };
  return campaigns
    .map((c) => evaluateGuard(c, byId.get(c.id) ?? null))
    .sort((a, b) => Number(a.isDemo) - Number(b.isDemo) || order[a.state] - order[b.state]);
}

/** Counts only non-DEMO campaigns, so a demo row never turns into a real alert. */
export function summarizeGuards(rows: GuardRow[]): Record<GuardState, number> & { total: number; demo: number } {
  const out = { sem_teto: 0, orcamento_acima: 0, atingido: 0, perto: 0, dentro: 0, total: 0, demo: 0 };
  for (const r of rows) {
    if (r.isDemo) { out.demo++; continue; }
    out.total++;
    out[r.state]++;
  }
  return out;
}

export type GuardInput = { maxDailyBudgetCents: number | null; maxTotalSpendCents: number | null };
const MAX_CENTS = 100_000_000_00; // 100 milhões na moeda da conta

/** Returns a Portuguese error or null. At least one cap is required; caps are whole cents above zero. */
export function validateGuardInput(input: GuardInput): string | null {
  const vals = [input.maxDailyBudgetCents, input.maxTotalSpendCents];
  if (vals.every((v) => v === null)) return "Informe pelo menos um teto (diário ou total).";
  for (const v of vals) {
    if (v === null) continue;
    if (!Number.isInteger(v) || v <= 0) return "O teto precisa ser um valor maior que zero.";
    if (v > MAX_CENTS) return "Valor de teto alto demais.";
  }
  if (input.maxDailyBudgetCents !== null && input.maxTotalSpendCents !== null && input.maxTotalSpendCents < input.maxDailyBudgetCents) {
    return "O teto total não pode ser menor que o teto diário.";
  }
  return null;
}

/** "12,50" / "12.50" / "1.234,56" → cents; empty → null; invalid → NaN. */
export function parseMoneyToCents(text: string): number | null {
  const t = text.trim().replace(/\s/g, "");
  if (!t) return null;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return Number.NaN;
  return Math.round(Number(normalized) * 100);
}
