/**
 * Recent activity (pure): merges real rows from the project's tables into one timeline.
 * Every event names the table it came from; demonstration rows never enter; a table that
 * could not be read is reported as "não verificado", never as "nada aconteceu".
 */
export type ActivityCategory = "vendas" | "campanhas" | "alertas" | "ia" | "criativos" | "publicacao" | "afiliados" | "integracoes" | "clientes";

export const ACTIVITY_CATEGORIES: Record<ActivityCategory, string> = {
  vendas: "Vendas", clientes: "Clientes", campanhas: "Campanhas", alertas: "Alertas", ia: "Ninja AI",
  criativos: "Criativos", publicacao: "Publicação gratuita", afiliados: "Afiliados", integracoes: "Integrações",
};

export type ActivityEvent = { id: string; at: string; category: ActivityCategory; title: string; detail: string | null; source: string; href: string };

export type ActivityInput = {
  orders?: Array<{ id: string; status: string; amount_cents: number; currency: string; data_kind: string | null; created_at: string; paid_at: string | null }>;
  customers?: Array<{ id: string; name: string | null; first_source: string | null; created_at: string }>;
  campaigns?: Array<{ id: string; name: string; channel: string | null; status: string | null; data_kind: string | null; created_at: string }>;
  alerts?: Array<{ id: string; title: string; severity: string | null; resolved: boolean; created_at: string }>;
  aiAudit?: Array<{ id: string; suggested_action: string | null; response_summary: string | null; applied: boolean; created_at: string }>;
  creatorProjects?: Array<{ id: string; name: string; kind: string; created_at: string }>;
  organic?: Array<{ id: string; status_atual: string; via_utilizada: string | null; log_erro: string | null; ultima_atualizacao: string | null; created_at: string }>;
  affiliate?: Array<{ id: string; commission_cents: number; currency: string; status: string; paid_at: string | null; created_at: string }>;
  integrations?: Array<{ id: string; provider_id: string; action: string; outcome: string; created_at: string }>;
  seoPages?: Array<{ id: string; title: string | null; slug: string; created_at: string }>;
};

export function formatMoney(cents: number, currency: string): string {
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100); }
  catch { return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`; }
}

const PAID = new Set(["paid", "approved", "completed"]);
const REFUND = new Set(["refunded", "chargeback", "canceled", "cancelled"]);
const SEV: Record<string, string> = { info: "informação", warning: "atenção", critical: "crítico" };
const ORGANIC: Record<string, string> = { aguardando: "na fila", processando: "sendo enviada", sucesso: "enviada", erro: "falhou" };
const VIA: Record<string, string> = { maps_local: "Google Maps", youtube_video: "YouTube", merchant_shopping: "Google Shopping", search_seo: "Pesquisa Google (SEO)" };
const OUTCOME: Record<string, string> = { success: "deu certo", ok: "deu certo", failure: "falhou", error: "falhou", denied: "foi recusada" };

export function buildActivity(input: ActivityInput, sinceIso: string): ActivityEvent[] {
  const ev: ActivityEvent[] = [];
  const since = Date.parse(sinceIso);
  const push = (e: ActivityEvent) => { const t = Date.parse(e.at); if (Number.isFinite(t) && t >= since) ev.push(e); };

  for (const o of input.orders ?? []) {
    if (o.data_kind === "DEMO") continue;
    const money = formatMoney(o.amount_cents, o.currency);
    if (o.paid_at && PAID.has(o.status)) push({ id: `order-paid-${o.id}`, at: o.paid_at, category: "vendas", title: `Venda confirmada · ${money}`, detail: null, source: "Pedidos", href: "/sales" });
    else if (REFUND.has(o.status)) push({ id: `order-${o.id}`, at: o.created_at, category: "vendas", title: `Pedido de ${money} está ${o.status === "chargeback" ? "contestado" : o.status === "refunded" ? "reembolsado" : "cancelado"}`, detail: "Data do pedido; a data do reembolso não fica registrada.", source: "Pedidos", href: "/sales" });
    else push({ id: `order-${o.id}`, at: o.created_at, category: "vendas", title: `Pedido registrado · ${money}`, detail: `Situação: ${o.status}`, source: "Pedidos", href: "/sales" });
  }
  for (const c of input.customers ?? []) push({ id: `customer-${c.id}`, at: c.created_at, category: "clientes", title: `Novo cliente${c.name ? `: ${c.name}` : ""}`, detail: c.first_source ? `Chegou por: ${c.first_source}` : null, source: "Clientes", href: "/sales" });
  for (const c of input.campaigns ?? []) {
    if (c.data_kind === "DEMO") continue;
    push({ id: `campaign-${c.id}`, at: c.created_at, category: "campanhas", title: `Campanha cadastrada: ${c.name}`, detail: [c.channel, c.status].filter(Boolean).join(" · ") || null, source: "Campanhas", href: "/campaigns" });
  }
  for (const a of input.alerts ?? []) push({ id: `alert-${a.id}`, at: a.created_at, category: "alertas", title: `Alerta: ${a.title}`, detail: `${SEV[a.severity ?? ""] ?? a.severity ?? "sem nível"}${a.resolved ? " · resolvido" : " · aberto"}`, source: "Alertas", href: "/alerts" });
  for (const a of input.aiAudit ?? []) {
    if (!a.applied) continue;
    push({ id: `ai-${a.id}`, at: a.created_at, category: "ia", title: `Ninja AI aplicou: ${a.suggested_action ?? "recomendação"}`, detail: a.response_summary, source: "Auditoria da Ninja AI", href: "/recomendacoes-ia" });
  }
  for (const p of input.creatorProjects ?? []) push({ id: `creator-${p.id}`, at: p.created_at, category: "criativos", title: `${p.kind === "image" ? "Imagem" : "Vídeo"} criado no editor: ${p.name}`, detail: null, source: "Projetos do editor", href: "/creator?aba=projetos" });
  for (const q of input.organic ?? []) push({ id: `organic-${q.id}`, at: q.ultima_atualizacao ?? q.created_at, category: "publicacao", title: `Publicação gratuita ${ORGANIC[q.status_atual] ?? q.status_atual}`, detail: q.status_atual === "erro" && q.log_erro ? q.log_erro.slice(0, 160) : q.via_utilizada ? VIA[q.via_utilizada] ?? q.via_utilizada : null, source: "Fila de publicação", href: "/campaigns?aba=publicacao-gratuita" });
  for (const a of input.affiliate ?? []) {
    const money = formatMoney(a.commission_cents, a.currency);
    push({ id: `aff-${a.id}`, at: a.created_at, category: "afiliados", title: `Comissão de afiliado registrada · ${money}`, detail: `Situação: ${a.status}`, source: "Comissões de afiliados", href: "/afiliados" });
    if (a.paid_at) push({ id: `aff-paid-${a.id}`, at: a.paid_at, category: "afiliados", title: `Pagamento de comissão anotado · ${money}`, detail: "Registro do pagamento feito por fora; o app não movimenta dinheiro.", source: "Comissões de afiliados", href: "/afiliados" });
  }
  for (const i of input.integrations ?? []) push({ id: `int-${i.id}`, at: i.created_at, category: "integracoes", title: `${i.provider_id}: ${i.action.replace(/_/g, " ")}`, detail: OUTCOME[i.outcome] ?? i.outcome, source: "Registro de integrações", href: "/integrations" });
  for (const s of input.seoPages ?? []) push({ id: `seo-${s.id}`, at: s.created_at, category: "publicacao", title: `Página de SEO criada: ${s.title || s.slug}`, detail: null, source: "Páginas de SEO", href: "/seo-auto" });

  return ev.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** Groups events by local day label for the timeline ("Hoje", "Ontem", or the date). */
export function groupByDay(events: ActivityEvent[], now = new Date()): Array<{ day: string; events: ActivityEvent[] }> {
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const today = key(now);
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const yesterday = key(y);
  const groups: Array<{ day: string; events: ActivityEvent[] }> = [];
  for (const e of events) {
    const d = new Date(e.at);
    const k = key(d);
    const label = k === today ? "Hoje" : k === yesterday ? "Ontem" : d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
    const last = groups[groups.length - 1];
    if (last && last.day === label) last.events.push(e); else groups.push({ day: label, events: [e] });
  }
  return groups;
}
