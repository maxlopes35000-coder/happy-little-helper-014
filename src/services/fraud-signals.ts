/**
 * Sinais de possível fraude — regras fixas sobre dados reais (OBSERVED). Nada é bloqueado:
 * cada sinal vai para revisão humana com os números que o dispararam.
 */

export type FraudOrder = { id: string; customer_id: string | null; affiliate_id: string | null; status: string; amount_cents: number; currency: string; data_kind: string | null; created_at: string };
export type FraudSession = { id: string; visitor_id: string | null; status: string; created_at: string };
export type Severity = "media" | "alta";
export type FraudSignal = { id: string; rule: string; title: string; severity: Severity; evidence: string[]; refs: string[]; nextStep: string };

export const FRAUD_RULES = {
  failedPayments: { count: 3, windowMs: 24 * 3600000 },
  refunds: { count: 2 },
  burst: { count: 3, windowMs: 10 * 60000 },
} as const;

function groupBy<T>(rows: T[], key: (r: T) => string | null): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) { const k = key(r); if (!k) continue; const l = m.get(k) ?? []; l.push(r); m.set(k, l); }
  return m;
}

/** Largest number of items inside any sliding window. */
function maxInWindow(times: number[], windowMs: number): { count: number; start: number } {
  const t = [...times].sort((a, b) => a - b);
  let best = { count: 0, start: 0 }, j = 0;
  for (let i = 0; i < t.length; i++) {
    while (t[i]! - t[j]! > windowMs) j++;
    if (i - j + 1 > best.count) best = { count: i - j + 1, start: t[j]! };
  }
  return best;
}

export function detectFraudSignals(input: {
  orders: FraudOrder[];
  sessions: FraudSession[];
  customerEmails: Record<string, string | null>;
  affiliateEmails: Record<string, string | null>;
}): FraudSignal[] {
  const out: FraudSignal[] = [];
  const orders = input.orders.filter((o) => o.data_kind === "OBSERVED");

  for (const [visitor, list] of groupBy(input.sessions.filter((s) => s.status === "failed"), (s) => s.visitor_id)) {
    const w = maxInWindow(list.map((s) => Date.parse(s.created_at)), FRAUD_RULES.failedPayments.windowMs);
    if (w.count >= FRAUD_RULES.failedPayments.count) {
      out.push({ id: `falhas-${visitor}`, rule: "falhas_repetidas", severity: "media", title: "Vários pagamentos recusados do mesmo visitante",
        evidence: [`${w.count} pagamentos recusados em 24 horas`, `Visitante ${visitor.slice(0, 12)}…`],
        refs: list.map((s) => s.id), nextStep: "Pode ser alguém testando cartões. Confira no painel do meio de pagamento antes de aprovar novos pedidos dessa pessoa." });
    }
  }

  for (const [customer, list] of groupBy(orders.filter((o) => o.status === "refunded"), (o) => o.customer_id)) {
    if (list.length >= FRAUD_RULES.refunds.count) {
      out.push({ id: `reembolsos-${customer}`, rule: "reembolsos_repetidos", severity: "alta", title: "Cliente com reembolsos repetidos",
        evidence: [`${list.length} pedidos reembolsados`, input.customerEmails[customer] ?? "Cliente sem e-mail"],
        refs: list.map((o) => o.id), nextStep: "Veja o histórico do cliente em Vendas → Clientes antes de liberar acesso ou comissão de novo." });
    }
  }

  for (const [customer, list] of groupBy(orders, (o) => o.customer_id)) {
    const w = maxInWindow(list.map((o) => Date.parse(o.created_at)), FRAUD_RULES.burst.windowMs);
    if (w.count >= FRAUD_RULES.burst.count) {
      out.push({ id: `rajada-${customer}`, rule: "rajada_pedidos", severity: "media", title: "Muitos pedidos do mesmo cliente em poucos minutos",
        evidence: [`${w.count} pedidos em 10 minutos`, input.customerEmails[customer] ?? "Cliente sem e-mail"],
        refs: list.map((o) => o.id), nextStep: "Pode ser clique duplo ou teste de cartão. Confira se algum pedido precisa ser cancelado." });
    }
  }

  for (const o of orders) {
    if (!o.affiliate_id || !o.customer_id) continue;
    const a = input.affiliateEmails[o.affiliate_id]?.trim().toLowerCase();
    const c = input.customerEmails[o.customer_id]?.trim().toLowerCase();
    if (a && c && a === c) {
      out.push({ id: `autoindicacao-${o.id}`, rule: "autoindicacao", severity: "alta", title: "Afiliado comprou pelo próprio link",
        evidence: [`E-mail do comprador igual ao do afiliado (${c})`], refs: [o.id],
        nextStep: "Decida se essa comissão vale. Nada foi estornado automaticamente." });
    }
  }

  const rank: Record<Severity, number> = { alta: 0, media: 1 };
  return out.sort((x, y) => rank[x.severity] - rank[y.severity]);
}
