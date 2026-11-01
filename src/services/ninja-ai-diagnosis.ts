/**
 * Ninja AI — Diagnóstico do negócio (pure, no I/O).
 * 1) buildDiagnosisFacts turns OBSERVED rows into numbered facts (F1, F2…), each with its source.
 * 2) The AI may only reason over those facts and must cite them.
 * 3) validateDiagnosis drops anything that cites no real fact — no number without a source.
 */

export type DiagnosisOrder = { amount_cents: number | null; fee_cents: number | null; status: string | null; currency: string | null; data_kind: string | null };
export type DiagnosisCampaign = { name: string | null; channel: string | null; spend_cents: number | null; clicks: number | null; impressions: number | null; conversions: number | null; data_kind: string | null };
export type DiagnosisProduct = { name: string | null; price_cents: number | null; cost_cents: number | null; status: string | null };

export type DiagnosisFact = { id: string; label: string; value: string; source: string };
export type DiagnosisFacts = { facts: DiagnosisFact[]; gaps: string[]; currency: string | null; sufficient: boolean };

export type DiagnosisTone = "positivo" | "atencao" | "risco" | "info";
export type DiagnosisFinding = { title: string; detail: string; tone: DiagnosisTone; factIds: string[] };
export type DiagnosisStep = { action: string; reason: string; factIds: string[] };
export type Diagnosis = { summary: string; findings: DiagnosisFinding[]; nextSteps: DiagnosisStep[]; missingData: string[] };

const PAID = new Set(["paid", "approved", "succeeded", "completed"]);
const REFUNDED = new Set(["refunded", "chargeback", "charged_back"]);
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const observed = (k: string | null) => (k ?? "OBSERVED") === "OBSERVED";

export function formatCents(cents: number, currency: string) {
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100); }
  catch { return `${(cents / 100).toFixed(2)} ${currency}`; }
}
const pct = (v: number) => `${(v * 100).toFixed(2).replace(".", ",")}%`;
const int = (v: number) => v.toLocaleString("pt-BR");

export function buildDiagnosisFacts(input: { periodLabel: string; orders: DiagnosisOrder[]; campaigns: DiagnosisCampaign[]; products: DiagnosisProduct[] }): DiagnosisFacts {
  const facts: DiagnosisFact[] = [];
  const gaps: string[] = [];
  const add = (label: string, value: string, source: string) => facts.push({ id: `F${facts.length + 1}`, label, value, source });
  const period = input.periodLabel;

  const orders = input.orders.filter((o) => observed(o.data_kind));
  const demoSkipped = input.orders.length - orders.length + input.campaigns.filter((c) => !observed(c.data_kind)).length;
  const paid = orders.filter((o) => PAID.has(String(o.status ?? "").toLowerCase()));
  const byCurrency = new Map<string, number>();
  for (const o of paid) { const c = String(o.currency ?? "").toUpperCase(); if (c) byCurrency.set(c, (byCurrency.get(c) ?? 0) + 1); }
  const currency = [...byCurrency.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const paidMain = currency ? paid.filter((o) => String(o.currency ?? "").toUpperCase() === currency) : [];
  const revenue = paidMain.reduce((s, o) => s + n(o.amount_cents), 0);
  const fees = paidMain.reduce((s, o) => s + n(o.fee_cents), 0);
  const refunds = orders.filter((o) => REFUNDED.has(String(o.status ?? "").toLowerCase())).length;
  const pending = orders.filter((o) => String(o.status ?? "").toLowerCase() === "pending").length;

  if (paid.length) {
    add("Pedidos pagos", int(paid.length), `Pedidos com status pago (${period})`);
    add("Receita", formatCents(revenue, currency!), `Soma dos pedidos pagos em ${currency} (${period})`);
    add("Ticket médio", formatCents(Math.round(revenue / Math.max(1, paidMain.length)), currency!), "Receita ÷ pedidos pagos na moeda principal");
    if (fees > 0) add("Taxas de pagamento", formatCents(fees, currency!), "Taxas registradas nos pedidos pagos");
    if (byCurrency.size > 1) gaps.push(`Há pedidos em ${byCurrency.size} moedas; só ${currency} entrou nas contas (sem conversão).`);
  } else gaps.push(`Nenhum pedido pago registrado (${period}).`);
  if (orders.length) {
    add("Pedidos reembolsados", int(refunds), `Pedidos com status de reembolso (${period})`);
    if (refunds && paid.length) add("Taxa de reembolso", pct(refunds / (paid.length + refunds)), "Reembolsados ÷ (pagos + reembolsados)");
    if (pending) add("Pedidos pendentes", int(pending), `Pedidos aguardando pagamento (${period})`);
  }

  const campaigns = input.campaigns.filter((c) => observed(c.data_kind));
  const spend = campaigns.reduce((s, c) => s + n(c.spend_cents), 0);
  const clicks = campaigns.reduce((s, c) => s + n(c.clicks), 0);
  const impressions = campaigns.reduce((s, c) => s + n(c.impressions), 0);
  const conversions = campaigns.reduce((s, c) => s + n(c.conversions), 0);
  if (campaigns.length) {
    add("Campanhas registradas", int(campaigns.length), `Campanhas do projeto (${period})`);
    // Campaign spend has no currency column: it is shown in the main sales currency only when one exists.
    if (spend > 0) add("Investimento em anúncios", currency ? formatCents(spend, currency) : `${(spend / 100).toFixed(2)} (moeda não informada)`, "Soma do investimento das campanhas");
    if (impressions > 0) add("Impressões", int(impressions), "Soma das campanhas");
    if (clicks > 0) add("Cliques", int(clicks), "Soma das campanhas");
    if (impressions > 0 && clicks > 0) add("CTR", pct(clicks / impressions), "Cliques ÷ impressões");
    if (conversions > 0) add("Conversões informadas", int(conversions), "Conversões registradas nas campanhas");
    if (conversions > 0 && spend > 0 && currency) add("Custo por conversão", formatCents(Math.round(spend / conversions), currency), "Investimento ÷ conversões");
    if (spend > 0 && revenue > 0) add("ROAS do período", `${(revenue / spend).toFixed(2).replace(".", ",")}x`, "Receita ÷ investimento (todos os pedidos pagos, não só os atribuídos)");
    const byChannel = new Map<string, number>();
    for (const c of campaigns) { const ch = String(c.channel ?? "").trim() || "sem canal"; byChannel.set(ch, (byChannel.get(ch) ?? 0) + n(c.spend_cents)); }
    const top = [...byChannel.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top && spend > 0) add("Canal com mais investimento", `${top[0]} (${pct(top[1] / spend)} do investimento)`, "Investimento por canal das campanhas");
    if (spend === 0) gaps.push("As campanhas não têm investimento registrado.");
  } else gaps.push(`Nenhuma campanha registrada (${period}).`);

  const active = input.products.filter((p) => (p.status ?? "active") !== "archived");
  if (active.length) {
    add("Produtos cadastrados", int(active.length), "Produtos do projeto");
    const noCost = active.filter((p) => p.cost_cents == null || n(p.cost_cents) <= 0).length;
    if (noCost) add("Produtos sem custo informado", int(noCost), "Produtos sem custo — a margem deles não pode ser calculada");
  } else gaps.push("Nenhum produto cadastrado.");

  if (demoSkipped > 0) gaps.push(`${demoSkipped} registro(s) de demonstração ou estimativa ficaram de fora.`);

  const sufficient = paid.length > 0 || spend > 0 || clicks > 0;
  return { facts, gaps, currency, sufficient };
}

const TONES = new Set<DiagnosisTone>(["positivo", "atencao", "risco", "info"]);
const clip = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Keeps only findings/steps that cite at least one real fact; never invents ids. */
export function validateDiagnosis(raw: unknown, factIds: string[]): Diagnosis | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const valid = new Set(factIds);
  const cite = (ids: unknown) => (Array.isArray(ids) ? [...new Set(ids.map((x) => String(x).trim().toUpperCase()).filter((x) => valid.has(x)))] : []);
  const findings = (Array.isArray(r.findings) ? r.findings : []).flatMap((f) => {
    if (!f || typeof f !== "object") return [];
    const o = f as Record<string, unknown>;
    const factIds = cite(o.fact_ids ?? o.factIds);
    const title = clip(o.title, 120), detail = clip(o.detail, 600);
    if (!factIds.length || !title) return [];
    const tone = TONES.has(o.tone as DiagnosisTone) ? (o.tone as DiagnosisTone) : "info";
    return [{ title, detail, tone, factIds }];
  }).slice(0, 6);
  const nextSteps = (Array.isArray(r.next_steps ?? r.nextSteps) ? (r.next_steps ?? r.nextSteps) as unknown[] : []).flatMap((s) => {
    if (!s || typeof s !== "object") return [];
    const o = s as Record<string, unknown>;
    const factIds = cite(o.fact_ids ?? o.factIds);
    const action = clip(o.action, 160);
    if (!factIds.length || !action) return [];
    return [{ action, reason: clip(o.reason, 400), factIds }];
  }).slice(0, 5);
  const missingData = (Array.isArray(r.missing_data ?? r.missingData) ? (r.missing_data ?? r.missingData) as unknown[] : []).map((m) => clip(m, 200)).filter(Boolean).slice(0, 6);
  const summary = clip(r.summary, 700);
  if (!summary && !findings.length) return null;
  return { summary, findings, nextSteps, missingData };
}

export function diagnosisPrompt(facts: DiagnosisFacts, periodLabel: string) {
  const lines = facts.facts.map((f) => `${f.id} | ${f.label}: ${f.value} (fonte: ${f.source})`).join("\n");
  const gaps = facts.gaps.length ? facts.gaps.map((g) => `- ${g}`).join("\n") : "- nenhuma";
  return `Período analisado: ${periodLabel}.\n\nFATOS OBSERVADOS (única fonte permitida):\n${lines}\n\nLACUNAS CONHECIDAS:\n${gaps}`;
}

export const DIAGNOSIS_INSTRUCTIONS = [
  "Você é o Ninja AI, mentor de negócios digitais do NINJA PROMAX. Responda em português do Brasil, linguagem simples e direta.",
  "Use SOMENTE os fatos numerados recebidos. Nunca invente números, porcentagens, benchmarks de mercado, metas ou promessas de resultado.",
  "Todo achado e todo próximo passo deve citar em fact_ids os IDs dos fatos que o sustentam (ex.: F1, F3). Se não houver fato que sustente, não escreva.",
  "Não faça contas novas além de comparações simples entre fatos citados. Se faltar dado para concluir algo, coloque em missing_data.",
  "tone: positivo (bom sinal), atencao (pede cuidado), risco (pode dar prejuízo), info (neutro).",
  "Limites: summary até 3 frases; até 5 findings; até 4 next_steps, cada um uma ação concreta que o dono pode fazer no app; missing_data até 4 itens.",
  "Nunca sugira gastar mais sem antes citar o dado que justifica e lembrar de definir um teto de orçamento.",
].join("\n");
