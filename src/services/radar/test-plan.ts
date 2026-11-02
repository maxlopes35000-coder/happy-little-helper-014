/**
 * Plano de teste (pure). A plan is a draft: it never spends money. Its max cost must fit the project's
 * Teto de Risco (same currency) — the database trigger enforces the same rule; this mirrors it for the screen.
 */
export type RiskCeiling = { maxTestCostCents: number; currency: string };

/** "1.234,56" / "1234.56" / "50" → cents; null when it is not a positive amount. */
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(/[^\d.,]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(","); const lastDot = s.lastIndexOf(".");
  const decimalSep = lastComma > lastDot ? "," : lastDot > lastComma && s.length - lastDot - 1 <= 2 ? "." : null;
  let normalized = s;
  if (decimalSep === ",") normalized = s.replace(/\./g, "").replace(",", ".");
  else if (decimalSep === ".") normalized = s.replace(/,/g, "");
  else normalized = s.replace(/[.,]/g, "");
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export type PlanCheck = { ok: true } | { ok: false; reason: string };

export function checkTestPlan(input: { maxCostCents: number | null; currency: string; ceiling: RiskCeiling | null; hypothesis: string; stopRule: string; durationDays: number }): PlanCheck {
  if (!input.ceiling) return { ok: false, reason: "Defina primeiro o Teto de Risco do projeto (o máximo que você aceita perder em um teste)." };
  if (input.maxCostCents == null) return { ok: false, reason: "Informe o custo máximo do teste." };
  if (input.currency !== input.ceiling.currency) return { ok: false, reason: `O teto está em ${input.ceiling.currency}; use a mesma moeda.` };
  if (input.maxCostCents > input.ceiling.maxTestCostCents) return { ok: false, reason: "O custo máximo passa do seu Teto de Risco. Diminua o valor ou revise o teto." };
  if (input.hypothesis.trim().length < 5) return { ok: false, reason: "Escreva a hipótese do teste (o que você quer descobrir)." };
  if (input.stopRule.trim().length < 5) return { ok: false, reason: "Escreva quando parar (ex.: parar se gastar o máximo sem nenhuma venda)." };
  if (!Number.isInteger(input.durationDays) || input.durationDays < 1 || input.durationDays > 30) return { ok: false, reason: "Duração entre 1 e 30 dias." };
  return { ok: true };
}

/** Friendly text for the database refusals raised by radar_test_plans_fill. */
export function testPlanDbError(message: string): string {
  if (message.includes("risk_ceiling_missing")) return "Defina primeiro o Teto de Risco do projeto.";
  if (message.includes("risk_ceiling_currency_mismatch")) return "A moeda do plano é diferente da moeda do Teto de Risco.";
  if (message.includes("test_plan_exceeds_risk_ceiling")) return "O banco recusou: o custo máximo passa do Teto de Risco.";
  return "Não foi possível salvar o plano agora.";
}
