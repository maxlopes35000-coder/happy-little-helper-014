/**
 * Ninja AI — Recomendações APLICAR (pure, no I/O).
 * Each card comes from a fixed, disclosed rule over OBSERVED project rows, carries the numbers that
 * triggered it, and (when possible) one concrete in-app action. The server rebuilds the list before
 * applying, so only an action that is still recommended right now can run — never one sent by the browser.
 */

export type RecCampaign = { id: string; name: string | null; channel: string | null; status: string | null; spend_cents: number | null; clicks: number | null; conversions: number | null; daily_budget_cents: number | null; data_kind: string | null };
export type RecProduct = { id: string; name: string | null; status: string | null; cost_cents: number | null; price_cents: number | null; currency: string | null };
export type RecOrder = { status: string | null; created_at: string; data_kind: string | null };

export type RecInput = {
  campaigns: RecCampaign[];
  /** Campaign ids that already have a saved spend cap (campaign_guardrails row). */
  guardedCampaignIds: string[];
  products: RecProduct[];
  orders: RecOrder[];
  /** Titles of alerts still open in the project — used to avoid duplicate reminders. */
  openAlertTitles: string[];
  /** Currency used to show campaign amounts (campaigns have no currency column). */
  currency: string | null;
  now: Date;
};

export type AlertSeverity = "crítico" | "atenção" | "informação";
export type RecAction =
  | { kind: "set_spend_cap"; campaignId: string; capCents: number }
  | { kind: "create_alert"; title: string; detail: string; severity: AlertSeverity };

export type RecEvidence = { label: string; value: string };
export type Recommendation = {
  id: string;
  title: string;
  why: string;
  rule: string;
  evidence: RecEvidence[];
  risk: "baixo" | "médio" | "alto";
  /** Plain description of exactly what APLICAR changes — and what it does not. */
  effect: string;
  action: RecAction;
  link: { label: string; href: "/campaigns" | "/commerce" | "/sales" | "/alerts" };
  alreadyDone: boolean;
};

/** Ninja rules (disclosed on screen). They are operating rules, not market benchmarks. */
export const RULES = {
  minClicksWithoutConversion: 100,
  pendingOrderHours: 24,
} as const;

const ACTIVE = new Set(["active", "ativa", "ativo", "running", "enabled", "live", "on"]);
const PENDING = new Set(["pending", "pendente", "awaiting_payment"]);
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const observed = (k: string | null) => (k ?? "OBSERVED") === "OBSERVED";
const int = (v: number) => v.toLocaleString("pt-BR");
const label = (s: string | null, fallback: string) => (s ?? "").trim() || fallback;

export function money(cents: number, currency: string | null) {
  if (!currency) return `${(cents / 100).toFixed(2).replace(".", ",")} (moeda da conta de anúncios)`;
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100); }
  catch { return `${(cents / 100).toFixed(2)} ${currency}`; }
}

export function buildRecommendations(input: RecInput): Recommendation[] {
  const out: Recommendation[] = [];
  const guarded = new Set(input.guardedCampaignIds);
  const openAlerts = new Set(input.openAlertTitles.map((t) => t.trim()));
  const alertCard = (r: Omit<Recommendation, "alreadyDone"> & { action: Extract<RecAction, { kind: "create_alert" }> }) =>
    out.push({ ...r, alreadyDone: openAlerts.has(r.action.title) });

  const campaigns = input.campaigns.filter((c) => observed(c.data_kind) && ACTIVE.has(String(c.status ?? "").toLowerCase()));

  // R1 — active campaign with a daily budget and no saved spend cap.
  for (const c of campaigns) {
    const budget = n(c.daily_budget_cents);
    if (budget <= 0 || guarded.has(c.id)) continue;
    const name = label(c.name, "Campanha sem nome");
    out.push({
      id: `cap:${c.id}`,
      title: `Definir teto de gasto diário para “${name}”`,
      why: "Esta campanha está ativa e não tem teto de gasto salvo. Sem teto, um aumento de orçamento não tem limite conferido.",
      rule: "Regra do Ninja: toda campanha ativa precisa de um teto de gasto.",
      evidence: [
        { label: "Situação", value: "ativa" },
        { label: "Orçamento diário registrado", value: money(budget, input.currency) },
        { label: "Teto salvo", value: "nenhum" },
      ],
      risk: "baixo",
      effect: `Salva um teto diário de ${money(budget, input.currency)} (o orçamento atual) nas travas desta campanha. Aumentos de orçamento feitos pelo NINJA passam a respeitar esse teto. Nada é alterado na plataforma de anúncios agora.`,
      action: { kind: "set_spend_cap", campaignId: c.id, capCents: budget },
      link: { label: "Ver campanhas", href: "/campaigns" },
      alreadyDone: false,
    });
  }

  // R2 — active campaign spending, with many clicks and no conversion.
  for (const c of campaigns) {
    const spend = n(c.spend_cents), clicks = n(c.clicks), conv = n(c.conversions);
    if (spend <= 0 || conv > 0 || clicks < RULES.minClicksWithoutConversion) continue;
    const name = label(c.name, "Campanha sem nome");
    const title = `Revisar campanha “${name}”: ${int(clicks)} cliques sem conversão`;
    alertCard({
      id: `noconv:${c.id}`,
      title,
      why: "A campanha está gastando e recebendo cliques, mas nenhuma conversão foi registrada. Pode ser a oferta, a página ou a medição.",
      rule: `Regra do Ninja: ${RULES.minClicksWithoutConversion} cliques ou mais sem nenhuma conversão pedem revisão.`,
      evidence: [
        { label: "Canal", value: label(c.channel, "sem canal") },
        { label: "Investimento", value: money(spend, input.currency) },
        { label: "Cliques", value: int(clicks) },
        { label: "Conversões", value: "0" },
      ],
      risk: "médio",
      effect: "Cria um alerta em Alertas para você revisar a página, a oferta e o rastreamento. A campanha não é pausada nem alterada.",
      action: { kind: "create_alert", title, detail: `${label(c.channel, "Sem canal")} · investimento ${money(spend, input.currency)} · ${int(clicks)} cliques · 0 conversões. Confira página, oferta e se a conversão está sendo registrada.`, severity: "atenção" },
      link: { label: "Abrir campanhas", href: "/campaigns" },
    });
  }

  const products = input.products.filter((p) => (p.status ?? "active") !== "archived");

  // R3 — product sold below its own cost.
  const belowCost = products.filter((p) => n(p.price_cents) > 0 && n(p.cost_cents) > n(p.price_cents));
  for (const p of belowCost) {
    const name = label(p.name, "Produto sem nome");
    const title = `Preço abaixo do custo: “${name}”`;
    const cur = (p.currency ?? "").toUpperCase() || null;
    alertCard({
      id: `belowcost:${p.id}`,
      title,
      why: "O custo cadastrado é maior que o preço de venda. Cada venda deste produto dá prejuízo antes mesmo de taxas e anúncios.",
      rule: "Regra do Ninja: preço precisa ser maior que o custo.",
      evidence: [
        { label: "Preço", value: money(n(p.price_cents), cur) },
        { label: "Custo", value: money(n(p.cost_cents), cur) },
      ],
      risk: "alto",
      effect: "Cria um alerta crítico em Alertas. O preço do produto não é mudado — você decide o novo valor.",
      action: { kind: "create_alert", title, detail: `Preço ${money(n(p.price_cents), cur)} · custo ${money(n(p.cost_cents), cur)}. Ajuste o preço ou o custo em Produtos.`, severity: "crítico" },
      link: { label: "Abrir produtos", href: "/commerce" },
    });
  }

  // R4 — products without cost: margin cannot be calculated.
  const noCost = products.filter((p) => p.cost_cents == null || n(p.cost_cents) <= 0);
  if (noCost.length) {
    const names = noCost.slice(0, 3).map((p) => label(p.name, "sem nome")).join(", ") + (noCost.length > 3 ? "…" : "");
    const title = noCost.length === 1 ? "Informar o custo de 1 produto" : `Informar o custo de ${noCost.length} produtos`;
    alertCard({
      id: "nocost",
      title,
      why: "Sem o custo, o lucro e a margem desses produtos não podem ser calculados — eles ficam fora das contas de lucro.",
      rule: "Regra do Ninja: todo produto ativo precisa de custo informado.",
      evidence: [
        { label: "Produtos sem custo", value: int(noCost.length) },
        { label: "Quais", value: names },
      ],
      risk: "médio",
      effect: "Cria um lembrete em Alertas com a lista dos produtos. Nenhum produto é alterado.",
      action: { kind: "create_alert", title, detail: `Produtos sem custo: ${noCost.map((p) => label(p.name, "sem nome")).slice(0, 10).join(", ")}.`, severity: "informação" },
      link: { label: "Abrir produtos", href: "/commerce" },
    });
  }

  // R5 — orders pending for too long.
  const limit = input.now.getTime() - RULES.pendingOrderHours * 3600_000;
  const stale = input.orders.filter((o) => observed(o.data_kind) && PENDING.has(String(o.status ?? "").toLowerCase()) && new Date(o.created_at).getTime() < limit);
  if (stale.length) {
    const title = stale.length === 1 ? `1 pedido pendente há mais de ${RULES.pendingOrderHours}h` : `${stale.length} pedidos pendentes há mais de ${RULES.pendingOrderHours}h`;
    alertCard({
      id: "pending",
      title,
      why: "Pedidos parados em pendente costumam ser pagamento abandonado ou aviso de pagamento que não chegou.",
      rule: `Regra do Ninja: pendente há mais de ${RULES.pendingOrderHours} horas pede conferência.`,
      evidence: [{ label: "Pedidos pendentes antigos", value: int(stale.length) }],
      risk: "médio",
      effect: "Cria um alerta em Alertas para você conferir esses pedidos. Nenhum pedido muda de situação.",
      action: { kind: "create_alert", title, detail: "Confira se o pagamento foi feito ou abandonado e se os avisos de venda estão chegando.", severity: "atenção" },
      link: { label: "Abrir vendas", href: "/sales" },
    });
  }

  const order = { alto: 0, "médio": 1, baixo: 2 } as const;
  return out.sort((a, b) => Number(a.alreadyDone) - Number(b.alreadyDone) || order[a.risk] - order[b.risk]);
}

/** Server-side gate: the id must match a card that is recommended right now and not yet done. */
export function pickApplicable(recs: Recommendation[], id: string): Recommendation | null {
  const r = recs.find((x) => x.id === id);
  return r && !r.alreadyDone ? r : null;
}
