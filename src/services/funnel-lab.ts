/**
 * Funil Lab — pure funnel math over OBSERVED rows only (no I/O, no benchmarks).
 * Every stage says where its number comes from; a stage with no records in the window is
 * "não medida" and is skipped in the conversion chain instead of being read as zero.
 * Rates carry a sample-size confidence; below 30 there is no conclusion.
 */

export type FunnelEvent = {
  event_name: string;
  visitor_id: string | null;
  session_id: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  data_kind: string | null;
  created_at: string;
};
export type FunnelSession = { id: string; status: string; visitor_id: string | null; created_at: string };
export type FunnelOrder = {
  id: string;
  status: string;
  amount_cents: number;
  currency: string;
  utm_source: string | null;
  utm_campaign: string | null;
  campaign_id: string | null;
  data_kind: string | null;
  created_at: string;
};

export type Confidence = "insuficiente" | "baixa" | "media" | "alta";
export const CONFIDENCE_LABEL: Record<Confidence, string> = { insuficiente: "Amostra pequena", baixa: "Confiança baixa", media: "Confiança média", alta: "Confiança alta" };
export const MIN_SAMPLE = 30;

export function confidenceFor(n: number): Confidence {
  if (n < MIN_SAMPLE) return "insuficiente";
  if (n < 100) return "baixa";
  if (n < 400) return "media";
  return "alta";
}

const PAID = new Set(["paid", "partially_refunded"]);
const VISIT_EVENTS = new Set(["page_view", "landing_view"]);
const CHECKOUT_EVENTS = new Set(["checkout_start", "checkout_started"]);
const REACHED_PAYMENT = new Set(["payment_pending", "paid", "failed"]);

export type StageId = "visitas" | "leads" | "checkout" | "pagamento" | "compra";
export type FunnelStage = {
  id: StageId;
  label: string;
  count: number;
  measured: boolean;
  source: string;
  /** vs. previous measured stage; null when not computable */
  rate: number | null;
  drop: number | null;
  previousCount: number | null;
  confidence: Confidence | null;
  /** count above the previous stage — tracking does not cover every step */
  inconsistent: boolean;
};

export type Abandonment = { started: number; stuck: number; failed: number; expired: number; cancelled: number; paid: number };

export type ChannelRow = {
  key: string;
  label: string;
  visitors: number;
  paidOrders: number;
  rate: number | null;
  confidence: Confidence | null;
  revenue: Record<string, number>;
};

export type Detection = {
  id: string;
  kind: "perda" | "pagamento" | "cobertura" | "canal_fraco" | "canal_forte" | "amostra";
  title: string;
  hypotheses: string[];
  evidence: string[];
  confidence: Confidence;
};

export type FunnelResult = {
  stages: FunnelStage[];
  abandonment: Abandonment;
  channels: ChannelRow[];
  campaigns: ChannelRow[];
  detections: Detection[];
  excludedNonObserved: number;
  revenue: Record<string, number>;
  paidOrders: number;
  visitors: number;
  overallRate: number | null;
};

const NO_UTM = "__direto__";

function visitorKey(e: { visitor_id: string | null; session_id: string | null }, fallback: string): string {
  return e.visitor_id || e.session_id || fallback;
}

function normKey(v: string | null | undefined): string {
  const s = (v ?? "").trim().toLowerCase();
  return s || NO_UTM;
}

/** Two-proportion z test; null when either side is below MIN_SAMPLE. */
export function twoProportionZ(x1: number, n1: number, x2: number, n2: number): number | null {
  if (n1 < MIN_SAMPLE || n2 < MIN_SAMPLE) return null;
  const p = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  if (!se) return null;
  return (x1 / n1 - x2 / n2) / se;
}

export function buildFunnel(
  input: { events: FunnelEvent[]; sessions: FunnelSession[]; orders: FunnelOrder[] },
  opts: { campaignNames?: Record<string, string> } = {},
): FunnelResult {
  const events = input.events.filter((e) => e.data_kind === "OBSERVED");
  const orders = input.orders.filter((o) => o.data_kind === "OBSERVED");
  const excludedNonObserved = input.events.length - events.length + input.orders.length - orders.length;

  // first page_view per visitor (first-touch channel inside the window)
  const sorted = [...events].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const visitorFirst = new Map<string, FunnelEvent>();
  const leadVisitors = new Set<string>();
  const checkoutEventVisitors = new Set<string>();
  sorted.forEach((e, i) => {
    const key = visitorKey(e, `ev-${i}`);
    if (VISIT_EVENTS.has(e.event_name) && !visitorFirst.has(key)) visitorFirst.set(key, e);
    if (e.event_name === "lead") leadVisitors.add(key);
    if (CHECKOUT_EVENTS.has(e.event_name)) checkoutEventVisitors.add(key);
  });

  const paidOrders = orders.filter((o) => PAID.has(o.status));
  const useSessions = input.sessions.length > 0;
  const checkoutCount = useSessions ? input.sessions.length : checkoutEventVisitors.size;
  const paymentCount = input.sessions.filter((s) => REACHED_PAYMENT.has(s.status)).length;

  const raw: Omit<FunnelStage, "rate" | "drop" | "previousCount" | "confidence" | "inconsistent">[] = [
    { id: "visitas", label: "Visitas", count: visitorFirst.size, measured: visitorFirst.size > 0, source: "Script de rastreamento (visitantes únicos)" },
    { id: "leads", label: "Contatos captados", count: leadVisitors.size, measured: leadVisitors.size > 0, source: "Script de rastreamento (contato captado)" },
    { id: "checkout", label: "Checkout iniciado", count: checkoutCount, measured: checkoutCount > 0, source: useSessions ? "Sessões de checkout do app" : "Script de rastreamento (início de checkout)" },
    { id: "pagamento", label: "Foi para o pagamento", count: paymentCount, measured: useSessions, source: "Sessões de checkout do app (pagamento pendente, pago ou recusado)" },
    { id: "compra", label: "Compra paga", count: paidOrders.length, measured: orders.length > 0, source: "Pedidos pagos (OBSERVADO)" },
  ];

  let prev: { count: number } | null = null;
  const stages: FunnelStage[] = raw.map((s) => {
    if (!s.measured) return { ...s, rate: null, drop: null, previousCount: null, confidence: null, inconsistent: false };
    if (!prev) { prev = s; return { ...s, rate: null, drop: null, previousCount: null, confidence: confidenceFor(s.count), inconsistent: false }; }
    const p: { count: number } = prev;
    const inconsistent = s.count > p.count;
    const rate = !inconsistent && p.count > 0 ? s.count / p.count : null;
    prev = s;
    return { ...s, rate, drop: rate === null ? null : 1 - rate, previousCount: p.count, confidence: confidenceFor(p.count), inconsistent };
  });

  const ab: Abandonment = { started: 0, stuck: 0, failed: 0, expired: 0, cancelled: 0, paid: 0 };
  for (const s of input.sessions) {
    ab.started++;
    if (s.status === "started" || s.status === "payment_pending") ab.stuck++;
    else if (s.status === "failed") ab.failed++;
    else if (s.status === "expired") ab.expired++;
    else if (s.status === "cancelled") ab.cancelled++;
    else if (s.status === "paid") ab.paid++;
  }

  const revenue: Record<string, number> = {};
  for (const o of paidOrders) revenue[o.currency.toUpperCase()] = (revenue[o.currency.toUpperCase()] ?? 0) + o.amount_cents;

  const group = (keyOfVisitor: (e: FunnelEvent) => string, keyOfOrder: (o: FunnelOrder) => string, label: (k: string) => string): ChannelRow[] => {
    const map = new Map<string, ChannelRow>();
    const get = (k: string) => {
      let row = map.get(k);
      if (!row) { row = { key: k, label: label(k), visitors: 0, paidOrders: 0, rate: null, confidence: null, revenue: {} }; map.set(k, row); }
      return row;
    };
    for (const e of visitorFirst.values()) get(keyOfVisitor(e)).visitors++;
    for (const o of paidOrders) {
      const row = get(keyOfOrder(o));
      row.paidOrders++;
      const cur = o.currency.toUpperCase();
      row.revenue[cur] = (row.revenue[cur] ?? 0) + o.amount_cents;
    }
    const tracked = visitorFirst.size > 0;
    for (const row of map.values()) {
      row.confidence = tracked ? confidenceFor(row.visitors) : null;
      row.rate = tracked && row.visitors > 0 && row.paidOrders <= row.visitors ? row.paidOrders / row.visitors : null;
    }
    return [...map.values()].sort((a, b) => b.paidOrders - a.paidOrders || b.visitors - a.visitors);
  };

  const channels = group((e) => normKey(e.utm_source), (o) => normKey(o.utm_source), (k) => (k === NO_UTM ? "Direto / sem UTM" : k));
  const names = opts.campaignNames ?? {};
  const campaigns = group(
    (e) => normKey(e.utm_campaign),
    (o) => (o.campaign_id && names[o.campaign_id] ? normKey(names[o.campaign_id]) : normKey(o.utm_campaign)),
    (k) => (k === NO_UTM ? "Sem campanha" : k),
  );

  const visitors = visitorFirst.size;
  const overallRate = visitors > 0 && orders.length > 0 && paidOrders.length <= visitors ? paidOrders.length / visitors : null;

  return {
    stages, abandonment: ab, channels, campaigns, excludedNonObserved, revenue,
    paidOrders: paidOrders.length, visitors, overallRate,
    detections: detect(stages, ab, channels, visitors),
  };
}

const HYPOTHESES: Record<string, string[]> = {
  "visitas>leads": ["A página não deixa claro o que a pessoa ganha ao deixar o contato.", "O formulário pede dados demais ou está escondido."],
  "visitas>checkout": ["A oferta ou a página não convencem antes do botão Comprar.", "O preço só aparece tarde e assusta.", "O público que chega não é o mesmo da promessa do anúncio."],
  "leads>checkout": ["Os contatos captados ainda não receberam motivo para comprar.", "Falta acompanhamento depois do cadastro."],
  "checkout>pagamento": ["O checkout pede informação demais.", "Frete, taxa ou parcelamento aparecem só no checkout.", "Problema técnico no formulário de pagamento."],
  "checkout>compra": ["Meio de pagamento preferido do público não está disponível.", "Custo extra surpreende no fim.", "Falta confiança (garantia, contato, avaliações reais)."],
  "pagamento>compra": ["Pagamentos recusados pelo banco ou cartão.", "Boleto/Pix gerado e não pago no prazo."],
};

/** Payment failure share that triggers the alert — a NINJA rule, not a market benchmark. */
export const PAYMENT_FAILURE_RULE = { minFailed: 5, share: 0.2 } as const;

function pct(n: number): string {
  return `${(n * 100).toFixed(1).replace(".", ",")}%`;
}

export function detect(stages: FunnelStage[], ab: Abandonment, channels: ChannelRow[], visitors: number): Detection[] {
  const out: Detection[] = [];
  const measured = stages.filter((s) => s.measured);
  if (!measured.length) return [{ id: "sem-dados", kind: "amostra", title: "Ainda não há registros no período", hypotheses: ["O script de rastreamento não está instalado no seu site, ou ainda não houve visitas e vendas."], evidence: ["Nenhuma visita, checkout ou pedido OBSERVADO no período."], confidence: "insuficiente" }];

  for (let i = 0; i < stages.length; i++) {
    const s = stages[i];
    if (!s || !s.inconsistent) continue;
    const prevStage = [...stages.slice(0, i)].reverse().find((x) => x.measured);
    out.push({
      id: `cobertura-${s.id}`, kind: "cobertura",
      title: `"${s.label}" tem mais registros que "${prevStage?.label ?? "a etapa anterior"}"`,
      hypotheses: ["O script de rastreamento não está em todas as páginas.", "Parte das vendas veio de fora do site (link direto, outra plataforma)."],
      evidence: [`${prevStage?.label}: ${s.previousCount}`, `${s.label}: ${s.count}`],
      confidence: "alta",
    });
  }

  const drops = stages.filter((s) => s.drop !== null && (s.previousCount ?? 0) >= MIN_SAMPLE);
  if (drops.length) {
    const worst = drops.reduce((a, b) => ((b.drop ?? 0) > (a.drop ?? 0) ? b : a));
    const idx = stages.indexOf(worst);
    const from = [...stages.slice(0, idx)].reverse().find((x) => x.measured)!;
    out.push({
      id: `perda-${from.id}-${worst.id}`, kind: "perda",
      title: `Maior perda: de "${from.label}" para "${worst.label}"`,
      hypotheses: HYPOTHESES[`${from.id}>${worst.id}`] ?? ["Revise o que a pessoa vê entre essas duas etapas."],
      evidence: [`${from.count} → ${worst.count} (${pct(worst.drop ?? 0)} saíram)`, `Amostra: ${from.count}`],
      confidence: confidenceFor(from.count),
    });
  }

  const reached = ab.paid + ab.failed;
  if (ab.failed >= PAYMENT_FAILURE_RULE.minFailed && reached > 0 && ab.failed / reached >= PAYMENT_FAILURE_RULE.share) {
    out.push({
      id: "pagamento-recusado", kind: "pagamento",
      title: "Muitos pagamentos recusados",
      hypotheses: HYPOTHESES["pagamento>compra"] ?? [],
      evidence: [`${ab.failed} recusados de ${reached} que chegaram ao fim (${pct(ab.failed / reached)})`, `Regra do NINJA: alerta a partir de ${PAYMENT_FAILURE_RULE.minFailed} recusas e ${pct(PAYMENT_FAILURE_RULE.share)}`],
      confidence: confidenceFor(reached),
    });
  }

  const totalPaid = channels.reduce((n, c) => n + c.paidOrders, 0);
  for (const c of channels) {
    const restVisitors = visitors - c.visitors;
    const restPaid = totalPaid - c.paidOrders;
    if (c.rate === null || restVisitors <= 0 || restPaid > restVisitors) continue;
    const z = twoProportionZ(c.paidOrders, c.visitors, restPaid, restVisitors);
    if (z === null || Math.abs(z) < 1.96) continue;
    const restRate = restPaid / restVisitors;
    const weak = z < 0;
    out.push({
      id: `canal-${c.key}`, kind: weak ? "canal_fraco" : "canal_forte",
      title: weak ? `"${c.label}" converte menos que o resto` : `"${c.label}" converte mais que o resto`,
      hypotheses: weak
        ? ["A promessa do anúncio ou post não bate com a página.", "O público desse canal está em outro momento de compra."]
        : ["Esse público combina com a oferta — vale testar mais verba ou mais conteúdo nesse canal, com teto."],
      evidence: [`${c.label}: ${c.paidOrders}/${c.visitors} (${pct(c.rate)})`, `Demais canais: ${restPaid}/${restVisitors} (${pct(restRate)})`, "Diferença estatística a 95% (teste z de duas proporções)"],
      confidence: confidenceFor(Math.min(c.visitors, restVisitors)),
    });
  }

  if (visitors > 0 && visitors < MIN_SAMPLE) {
    out.push({ id: "amostra-pequena", kind: "amostra", title: "Poucas visitas para concluir", hypotheses: ["Espere juntar pelo menos 30 visitas no período antes de mudar a oferta."], evidence: [`${visitors} visitas`], confidence: "insuficiente" });
  }
  return out;
}

// ── Offer simulation (nothing is changed for real) ─────────────────────────────

export type OfferSimInput = {
  visitors: number;
  conversionRate: number; // 0..1
  conversionOrigin: "OBSERVADO" | "INFORMADO";
  priceCents: number;
  unitCostCents: number | null;
  newPriceCents: number;
  /** user assumption: relative change in conversion, e.g. -10 = 10% fewer buyers */
  conversionChangePct: number;
};

export type OfferSimResult = {
  current: { orders: number; revenueCents: number; profitCents: number | null };
  simulated: { conversionRate: number; orders: number; revenueCents: number; profitCents: number | null };
  /** conversion the new price needs to keep the current profit (or revenue when cost unknown) */
  breakEvenRate: number | null;
  breakEvenBasis: "lucro" | "receita";
  formulas: string[];
  excluded: string[];
};

export function validateOfferSim(i: OfferSimInput): string | null {
  if (!Number.isFinite(i.visitors) || i.visitors <= 0) return "Informe quantas visitas usar (maior que zero).";
  if (!Number.isFinite(i.conversionRate) || i.conversionRate <= 0 || i.conversionRate > 1) return "A conversão precisa estar entre 0% e 100%.";
  if (!Number.isInteger(i.priceCents) || i.priceCents <= 0) return "Informe o preço atual.";
  if (!Number.isInteger(i.newPriceCents) || i.newPriceCents <= 0) return "Informe o novo preço.";
  if (i.unitCostCents !== null && (!Number.isInteger(i.unitCostCents) || i.unitCostCents < 0)) return "Custo inválido.";
  if (!Number.isFinite(i.conversionChangePct) || i.conversionChangePct < -100 || i.conversionChangePct > 500) return "A mudança de conversão precisa ficar entre -100% e +500%.";
  return null;
}

export function simulateOffer(i: OfferSimInput): OfferSimResult {
  const newRate = Math.min(1, Math.max(0, i.conversionRate * (1 + i.conversionChangePct / 100)));
  const orders = i.visitors * i.conversionRate;
  const simOrders = i.visitors * newRate;
  const hasCost = i.unitCostCents !== null;
  const unit = i.unitCostCents ?? 0;
  const profit = hasCost ? orders * (i.priceCents - unit) : null;
  const simProfit = hasCost ? simOrders * (i.newPriceCents - unit) : null;
  let breakEvenRate: number | null = null;
  if (hasCost) {
    const newMargin = i.newPriceCents - unit;
    breakEvenRate = newMargin > 0 && profit !== null ? profit / (i.visitors * newMargin) : null;
  } else {
    breakEvenRate = (orders * i.priceCents) / (i.visitors * i.newPriceCents);
  }
  if (breakEvenRate !== null && breakEvenRate > 1) breakEvenRate = null;
  return {
    current: { orders, revenueCents: orders * i.priceCents, profitCents: profit },
    simulated: { conversionRate: newRate, orders: simOrders, revenueCents: simOrders * i.newPriceCents, profitCents: simProfit },
    breakEvenRate,
    breakEvenBasis: hasCost ? "lucro" : "receita",
    formulas: [
      "Pedidos = visitas × conversão",
      "Receita = pedidos × preço",
      ...(hasCost ? ["Lucro bruto = pedidos × (preço − custo do produto)"] : []),
      "Nova conversão = conversão atual × (1 + mudança que você supôs)",
      hasCost ? "Conversão de empate = lucro atual ÷ (visitas × (novo preço − custo))" : "Conversão de empate = receita atual ÷ (visitas × novo preço)",
    ],
    excluded: hasCost ? [] : ["Lucro: o produto não tem custo cadastrado, então só a receita é comparada."],
  };
}
