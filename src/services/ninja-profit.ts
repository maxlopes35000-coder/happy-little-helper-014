/**
 * NINJA Profit — pure profit statement from observed rows. No currency conversion, no invented costs:
 * anything that cannot be counted is reported in `warnings` instead of being treated as zero.
 */

export const PAID_STATUSES = new Set(["paid", "approved", "succeeded", "completed"]);
export const REFUND_STATUSES = new Set(["refunded", "refund", "chargeback", "reversed"]);
const COMMISSION_EXCLUDED = new Set(["reversed", "cancelled", "canceled", "rejected"]);

export type ProfitOrder = { status: string; amountCents: number; feeCents: number; currency: string; productId: string | null; quantity: number; dataKind: string };
export type ProfitCommission = { commissionCents: number; currency: string | null; status: string };
export type OperatingCost = { id: string; name: string; amountCents: number; currency: string; recurrence: "mensal" | "unico"; startsOn: string; endsOn: string | null };

export type ProfitLineKey = "receita" | "reembolsos" | "taxas" | "custo_produto" | "midia" | "comissoes" | "custos_operacionais";
export type ProfitLine = { key: ProfitLineKey; label: string; cents: number };

export type ProfitStatement = {
  currency: string;
  lines: ProfitLine[];
  netCents: number;
  /** null when there is no revenue to divide by. */
  marginPct: number | null;
  paidOrders: number;
  warnings: {
    otherCurrencyOrders: number;
    demoOrdersExcluded: number;
    zeroCostOrders: number;
    unknownProductOrders: number;
    otherCurrencyCosts: string[];
  };
};

const DAY_MS = 86_400_000;
const toDay = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const daysInMonth = (t: number) => { const d = new Date(t); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };

/**
 * Share of operating costs that falls inside [periodStart, periodEnd] (inclusive dates, YYYY-MM-DD).
 * Monthly costs accrue day by day as amount / days-in-that-month; one-off costs count fully on their start date.
 */
export function prorateOperatingCosts(costs: OperatingCost[], periodStart: string, periodEnd: string, currency: string) {
  const from = toDay(periodStart), to = toDay(periodEnd);
  let cents = 0;
  const otherCurrency: string[] = [];
  for (const c of costs) {
    if (c.currency !== currency) { otherCurrency.push(c.name); continue; }
    const start = toDay(c.startsOn);
    if (c.recurrence === "unico") { if (start >= from && start <= to) cents += c.amountCents; continue; }
    const end = c.endsOn ? toDay(c.endsOn) : Infinity;
    for (let t = Math.max(from, start); t <= Math.min(to, end); t += DAY_MS) cents += c.amountCents / daysInMonth(t);
  }
  return { cents: Math.round(cents), otherCurrency };
}

function mainCurrency(orders: ProfitOrder[], fallback: string) {
  const count = new Map<string, number>();
  for (const o of orders) if (o.dataKind === "OBSERVED" && PAID_STATUSES.has(o.status.toLowerCase())) count.set(o.currency, (count.get(o.currency) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? fallback;
}

export function buildProfitStatement(input: {
  orders: ProfitOrder[];
  productCosts: Map<string, number>;
  mediaSpendCents: number;
  commissions: ProfitCommission[];
  operatingCosts: OperatingCost[];
  periodStart: string;
  periodEnd: string;
  fallbackCurrency?: string;
}): ProfitStatement {
  const currency = mainCurrency(input.orders, input.fallbackCurrency ?? "BRL");
  let revenue = 0, refunds = 0, fees = 0, productCost = 0, paidOrders = 0;
  const warnings = { otherCurrencyOrders: 0, demoOrdersExcluded: 0, zeroCostOrders: 0, unknownProductOrders: 0, otherCurrencyCosts: [] as string[] };

  for (const o of input.orders) {
    if (o.dataKind !== "OBSERVED") { warnings.demoOrdersExcluded += 1; continue; }
    if (o.currency !== currency) { warnings.otherCurrencyOrders += 1; continue; }
    const status = o.status.toLowerCase();
    if (REFUND_STATUSES.has(status)) { refunds += Math.max(0, o.amountCents); continue; }
    if (!PAID_STATUSES.has(status)) continue;
    paidOrders += 1;
    revenue += Math.max(0, o.amountCents);
    fees += Math.max(0, o.feeCents);
    const qty = Math.max(1, o.quantity || 1);
    if (!o.productId || !input.productCosts.has(o.productId)) { warnings.unknownProductOrders += 1; continue; }
    const unit = input.productCosts.get(o.productId)!;
    if (unit <= 0) warnings.zeroCostOrders += 1;
    productCost += Math.max(0, unit) * qty;
  }

  const commissions = input.commissions
    .filter((c) => !COMMISSION_EXCLUDED.has(c.status.toLowerCase()) && (c.currency ?? currency) === currency)
    .reduce((t, c) => t + Math.max(0, c.commissionCents), 0);
  const op = prorateOperatingCosts(input.operatingCosts, input.periodStart, input.periodEnd, currency);
  warnings.otherCurrencyCosts = op.otherCurrency;

  const lines: ProfitLine[] = [
    { key: "receita", label: "Receita de pedidos pagos", cents: revenue },
    { key: "reembolsos", label: "Reembolsos e estornos", cents: -refunds },
    { key: "taxas", label: "Taxas de pagamento", cents: -fees },
    { key: "custo_produto", label: "Custo dos produtos", cents: -productCost },
    { key: "midia", label: "Investimento em mídia", cents: -Math.max(0, input.mediaSpendCents) },
    { key: "comissoes", label: "Comissões de afiliados", cents: -commissions },
    { key: "custos_operacionais", label: "Custos operacionais (proporcionais ao período)", cents: -op.cents },
  ];
  const netCents = lines.reduce((t, l) => t + l.cents, 0);
  return { currency, lines, netCents, marginPct: revenue > 0 ? (netCents / revenue) * 100 : null, paidOrders, warnings };
}

/** Inclusive date range (YYYY-MM-DD, UTC) for the last N days ending today. */
export function lastNDays(days: number, now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(end.getTime() - (days - 1) * DAY_MS);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { startDate: fmt(start), endDate: fmt(end), startIso: start.toISOString(), endIsoExclusive: new Date(end.getTime() + DAY_MS).toISOString() };
}
