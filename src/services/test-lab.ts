/**
 * Laboratório de testes + Teto de Risco (A6 C2/C3) — pure. The database trigger radar_test_plans_fill
 * is authoritative; these functions mirror it for the screen and compute honest summaries.
 */
export const COOLING_MS = 10 * 60 * 1000;

export type LabPlan = {
  id: string;
  status: string;
  max_cost_cents: number;
  currency: string;
  duration_days: number;
  created_at: string;
  cooling_started_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  outcome: string | null;
  learning: string | null;
  spent_cents: number | null;
  revenue_cents: number | null;
};

/** Milliseconds left in the 10-minute cooling-off; null when cooling never started. */
export function coolingRemainingMs(coolingStartedAt: string | null, now: Date = new Date()): number | null {
  if (!coolingStartedAt) return null;
  const left = Date.parse(coolingStartedAt) + COOLING_MS - now.getTime();
  return Math.max(0, left);
}

/** Days left for a running test (0 = last day or overdue); null when not running. */
export function daysLeft(plan: Pick<LabPlan, "status" | "started_at" | "duration_days">, now: Date = new Date()): number | null {
  if (plan.status !== "em_andamento" || !plan.started_at) return null;
  const end = Date.parse(plan.started_at) + plan.duration_days * 86_400_000;
  return Math.max(0, Math.ceil((end - now.getTime()) / 86_400_000));
}

export type Caps = { maxTestCostCents: number; dailyCapCents: number | null; weeklyCapCents: number | null; monthlyCapCents: number | null; currency: string };

function startOfMonthUtc(now: Date) { return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1); }
function startOfIsoWeekUtc(now: Date) {
  const d = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dow = (new Date(d).getUTCDay() + 6) % 7; // Monday = 0, same as date_trunc('week')
  return d - dow * 86_400_000;
}

/** Money committed by plans (drafts, running, closed) created in the period — same rule the database uses. */
export function committedCents(plans: LabPlan[], period: "week" | "month", now: Date = new Date()): number {
  const from = period === "month" ? startOfMonthUtc(now) : startOfIsoWeekUtc(now);
  return plans
    .filter((p) => ["rascunho", "em_andamento", "encerrado"].includes(p.status) && Date.parse(p.created_at) >= from)
    .reduce((s, p) => s + p.max_cost_cents, 0);
}

export type CapCheck = { ok: true } | { ok: false; reason: string };

export function checkAgainstCaps(input: { maxCostCents: number; durationDays: number; caps: Caps; plans: LabPlan[]; now?: Date }): CapCheck {
  const { maxCostCents, durationDays, caps, plans } = input;
  const now = input.now ?? new Date();
  if (maxCostCents > caps.maxTestCostCents) return { ok: false, reason: "Passa do máximo por teste do seu Teto de Risco." };
  if (caps.dailyCapCents != null && Math.ceil(maxCostCents / durationDays) > caps.dailyCapCents) return { ok: false, reason: "O gasto por dia deste teste passa do seu limite diário." };
  if (caps.weeklyCapCents != null && committedCents(plans, "week", now) + maxCostCents > caps.weeklyCapCents) return { ok: false, reason: "Somado aos planos desta semana, passa do seu limite semanal." };
  if (caps.monthlyCapCents != null && committedCents(plans, "month", now) + maxCostCents > caps.monthlyCapCents) return { ok: false, reason: "Somado aos planos deste mês, passa do seu limite mensal." };
  return { ok: true };
}

/** "Dobrar para recuperar": loss in last 30 days + bigger than the previous plan ⇒ needs a written reason (≥ 20 chars). */
export function needsEscalationJustification(plans: LabPlan[], maxCostCents: number, now: Date = new Date()): boolean {
  const since = now.getTime() - 30 * 86_400_000;
  const hadLoss = plans.some((p) => p.status === "encerrado" && p.ended_at && Date.parse(p.ended_at) >= since && (p.spent_cents ?? 0) > (p.revenue_cents ?? 0));
  const last = [...plans].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return hadLoss && last != null && maxCostCents > last.max_cost_cents;
}

export type History = { total: number; closed: number; learned: number; hits: number; misses: number; inconclusive: number; spentCents: number; hitRate: number | null; sample: number };

/** Hit rate without make-up: hits ÷ (hits + misses); inconclusive tests are reported, not counted as hits. Null with no decided tests. */
export function labHistory(plans: LabPlan[]): History {
  const closed = plans.filter((p) => p.status === "encerrado");
  const hits = closed.filter((p) => p.outcome === "acertou").length;
  const misses = closed.filter((p) => p.outcome === "errou").length;
  const sample = hits + misses;
  return {
    total: plans.filter((p) => p.status !== "arquivado").length,
    closed: closed.length,
    learned: closed.filter((p) => (p.learning ?? "").trim().length >= 5).length,
    hits, misses,
    inconclusive: closed.filter((p) => p.outcome === "inconclusivo").length,
    spentCents: closed.reduce((s, p) => s + (p.spent_cents ?? 0), 0),
    hitRate: sample ? hits / sample : null,
    sample,
  };
}

export function labDbError(message: string): string {
  const map: Array<[string, string]> = [
    ["test_plan_exceeds_daily_cap", "O banco recusou: o gasto por dia passa do seu limite diário."],
    ["test_plan_exceeds_weekly_cap", "O banco recusou: somado aos planos da semana, passa do limite semanal."],
    ["test_plan_exceeds_monthly_cap", "O banco recusou: somado aos planos do mês, passa do limite mensal."],
    ["test_plan_exceeds_risk_ceiling", "O banco recusou: o custo máximo passa do Teto de Risco."],
    ["risk_ceiling_missing", "Defina primeiro o Teto de Risco do projeto."],
    ["risk_ceiling_currency_mismatch", "A moeda do plano é diferente da moeda do Teto de Risco."],
    ["similar_test_needs_review", "Já existe um teste desta oferta em andamento ou encerrado sem aprendizado. Registre o pós-teste antes de abrir outro."],
    ["escalation_needs_justification", "Você teve perda nos últimos 30 dias e este plano é maior que o anterior. Escreva por quê (pelo menos 20 letras)."],
    ["cooling_off_not_finished", "O esfriamento de 10 minutos ainda não terminou."],
    ["test_plan_needs_outcome", "Diga se o teste acertou, errou ou foi inconclusivo."],
    ["test_plan_needs_learning", "Escreva o aprendizado em uma frase antes de encerrar."],
    ["test_plan_not_started", "Este plano ainda não começou."],
    ["test_plan_cannot_go_back", "Um teste em andamento não volta para rascunho."],
    ["row-level security", "Seu papel neste projeto só permite ver."],
  ];
  return map.find(([k]) => message.includes(k))?.[1] ?? "Não foi possível salvar agora.";
}

/** "Hoje": paid OBSERVED sales since 00:00 UTC, summed per currency (never converted). */
export function salesTodayByCurrency(orders: Array<{ data_kind: string; status: string; amount_cents: number; currency: string; paid_at: string | null; created_at: string }>, paidStatuses: Set<string>, now: Date = new Date()): Array<{ currency: string; cents: number; count: number }> {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const map = new Map<string, { cents: number; count: number }>();
  for (const o of orders) {
    if (o.data_kind !== "OBSERVED" || !paidStatuses.has(o.status.toLowerCase())) continue;
    if (Date.parse(o.paid_at ?? o.created_at) < start) continue;
    const cur = map.get(o.currency) ?? { cents: 0, count: 0 };
    map.set(o.currency, { cents: cur.cents + o.amount_cents, count: cur.count + 1 });
  }
  return [...map].map(([currency, v]) => ({ currency, ...v }));
}
