import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useProducts } from "../lib/ninja-crud";
import { useDeleteViability, useSaveViability, useViabilityAssessments, useViabilityHistory, type ViabilityRecord } from "../lib/viability-data";
import {
  EMPTY_INPUTS,
  EMPTY_TEST,
  GATE_LABEL,
  MIN_SPEND_IN_BREAK_EVEN_CPAS,
  MIN_TEST_ORDERS,
  VALIDATION_CHECKLIST,
  VALIDATION_LABEL,
  calculateMargin,
  evaluateChecklist,
  evaluateRoiGate,
  type ChecklistAnswer,
  type ChecklistAnswers,
  type GateDecision,
  type ManualStage,
  type Metric,
  type TestResults,
  type ViabilityInputs,
} from "../services/ninja-viability";

const TITLE = "Viabilidade e margem — NINJA PROMAX";
const DESCRIPTION = "Calcule a margem real por pedido, o custo de aquisição de equilíbrio e confira se um produto está pronto para um teste controlado.";

export const Route = createFileRoute("/viabilidade")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ViabilityPage,
});

type MoneyKey = "priceCents" | "productCostCents" | "shippingCents" | "paymentFeeFixedCents" | "otherCostsCents" | "cpaCents" | "testBudgetCents";
type PctKey = "commissionPct" | "paymentFeePct" | "taxPct" | "refundRatePct" | "conversionRatePct";
type Field = { key: MoneyKey | PctKey; label: string; kind: "money" | "pct"; required?: boolean; hint?: string };

const OWN_FIELDS: Field[] = [
  { key: "priceCents", label: "Preço de venda", kind: "money", required: true },
  { key: "productCostCents", label: "Custo do produto por pedido", kind: "money", required: true, hint: "Fornecedor, produção ou entrega digital." },
  { key: "commissionPct", label: "Comissão paga a afiliados", kind: "pct" },
  { key: "shippingCents", label: "Frete pago por você", kind: "money" },
  { key: "paymentFeePct", label: "Taxa de pagamento", kind: "pct" },
  { key: "paymentFeeFixedCents", label: "Taxa fixa por pedido", kind: "money" },
  { key: "taxPct", label: "Impostos estimados", kind: "pct", hint: "Estimativa; confirme com seu contador." },
  { key: "refundRatePct", label: "Reembolsos estimados", kind: "pct" },
  { key: "otherCostsCents", label: "Outros custos por pedido", kind: "money" },
];
const AFFILIATE_FIELDS: Field[] = [
  { key: "priceCents", label: "Preço do produto na plataforma", kind: "money", required: true },
  { key: "commissionPct", label: "Sua comissão", kind: "pct", required: true, hint: "Como está documentada no programa de afiliados." },
  { key: "refundRatePct", label: "Reembolsos estimados", kind: "pct" },
  { key: "taxPct", label: "Impostos sobre a comissão", kind: "pct", hint: "Estimativa; confirme com seu contador." },
  { key: "otherCostsCents", label: "Outros custos por venda", kind: "money" },
];
const ACQ_FIELDS: Field[] = [
  { key: "cpaCents", label: "Custo de aquisição estimado (CPA)", kind: "money" },
  { key: "conversionRatePct", label: "Taxa de conversão estimada", kind: "pct" },
  { key: "testBudgetCents", label: "Orçamento de teste", kind: "money", hint: "Valor que você pode perder sem comprometer o caixa." },
];

type FormText = Record<MoneyKey | PctKey, string>;
type TestText = { spend: string; revenue: string; orders: string };

/** Accepts "29,90", "1.299,90" or "29.90"; returns null for empty or invalid. */
export function parseDecimal(s: string): number | null {
  const t = s.replace(/\s|R\$|%/g, "");
  if (!t) return null;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const toCents = (s: string) => { const n = parseDecimal(s); return n === null ? null : Math.round(n * 100); };
const centsText = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2).replace(".", ","));
const pctText = (p: number | null) => (p === null ? "" : String(p).replace(".", ","));

const EMPTY_TEXT: FormText = { priceCents: "", productCostCents: "", commissionPct: "", shippingCents: "", paymentFeePct: "", paymentFeeFixedCents: "", taxPct: "", refundRatePct: "", otherCostsCents: "", cpaCents: "", conversionRatePct: "", testBudgetCents: "" };

function inputsToText(i: ViabilityInputs): FormText {
  const out = { ...EMPTY_TEXT };
  for (const f of [...OWN_FIELDS, ...AFFILIATE_FIELDS, ...ACQ_FIELDS]) out[f.key] = f.kind === "money" ? centsText(i[f.key]) : pctText(i[f.key]);
  return out;
}

const GATE_TONE: Record<GateDecision, string> = {
  dados_insuficientes: "border-white/15 text-slate-200",
  margem_nao_demonstrada: "border-[#FF6600]/50 text-orange-200",
  elegivel_teste_limitado: "border-emerald-400/40 text-emerald-200",
  teste_em_andamento: "border-sky-400/40 text-sky-200",
  resultado_inconclusivo: "border-white/15 text-slate-200",
  resultado_positivo: "border-emerald-400/40 text-emerald-200",
  resultado_negativo: "border-[#FF0033]/60 text-red-200",
  necessita_revisao: "border-[#FF6600]/50 text-orange-200",
};

function ViabilityPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const products = useProducts(projectId);
  const saved = useViabilityAssessments(projectId);
  const save = useSaveViability(projectId);
  const remove = useDeleteViability(projectId);

  const [currentId, setCurrentId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [productId, setProductId] = useState<string | null>(null);
  const [mode, setMode] = useState<ViabilityInputs["mode"]>("own");
  const [currency, setCurrency] = useState("BRL");
  const [evidence, setEvidence] = useState<ViabilityInputs["evidence"]>("nenhuma");
  const [text, setText] = useState<FormText>(EMPTY_TEXT);
  const [testStatus, setTestStatus] = useState<TestResults["status"]>("nao_iniciado");
  const [testText, setTestText] = useState<TestText>({ spend: "", revenue: "", orders: "" });
  const [answers, setAnswers] = useState<ChecklistAnswers>({});
  const [stage, setStage] = useState<ManualStage | null>(null);
  const [criterion, setCriterion] = useState("");
  const [period, setPeriod] = useState("");
  const [nextAction, setNextAction] = useState("");

  const inputs: ViabilityInputs = useMemo(() => {
    const i: ViabilityInputs = { ...EMPTY_INPUTS, mode, currency, evidence };
    for (const f of [...OWN_FIELDS, ...AFFILIATE_FIELDS, ...ACQ_FIELDS]) i[f.key] = f.kind === "money" ? toCents(text[f.key]) : parseDecimal(text[f.key]);
    if (mode === "affiliate") { i.productCostCents = null; i.shippingCents = null; i.paymentFeePct = null; i.paymentFeeFixedCents = null; }
    return i;
  }, [mode, currency, evidence, text]);
  const test: TestResults = useMemo(() => {
    const orders = parseDecimal(testText.orders);
    return { ...EMPTY_TEST, status: testStatus, spendCents: toCents(testText.spend), revenueCents: toCents(testText.revenue), orders: orders === null ? null : Math.floor(orders) };
  }, [testStatus, testText]);

  const margin = useMemo(() => calculateMargin(inputs), [inputs]);
  const gate = useMemo(() => evaluateRoiGate(inputs, test), [inputs, test]);
  const validation = useMemo(() => evaluateChecklist(answers, { stage, criterion, period }), [answers, stage, criterion, period]);
  const money = (c: number | null) => (c === null ? "—" : formatMoney(c, currency));

  const load = (r: ViabilityRecord | null) => {
    setCurrentId(r?.id ?? null);
    setName(r?.name ?? "");
    setProductId(r?.productId ?? null);
    setMode(r?.inputs.mode ?? "own");
    setCurrency(r?.inputs.currency ?? "BRL");
    setEvidence(r?.inputs.evidence ?? "nenhuma");
    setText(r ? inputsToText(r.inputs) : EMPTY_TEXT);
    setTestStatus(r?.test.status ?? "nao_iniciado");
    setTestText({ spend: centsText(r?.test.spendCents ?? null), revenue: centsText(r?.test.revenueCents ?? null), orders: r?.test.orders == null ? "" : String(r.test.orders) });
    setAnswers(r?.checklist ?? {});
    setStage(r?.manualStage ?? null);
    setCriterion(r?.criterion ?? "");
    setPeriod(r?.period ?? "");
    setNextAction(r?.nextAction ?? "");
  };

  // Open the most recent saved assessment once the list arrives.
  const [autoLoaded, setAutoLoaded] = useState(false);
  useEffect(() => {
    if (!autoLoaded && saved.data) { setAutoLoaded(true); if (saved.data[0]) load(saved.data[0]); }
  }, [saved.data, autoLoaded]);

  const linkProduct = (id: string) => {
    const p = products.data?.find((x) => x.id === id) ?? null;
    setProductId(p?.id ?? null);
    if (!p) return;
    if (!name.trim()) setName(p.name);
    setCurrency(p.currency || "BRL");
    setText((t) => ({
      ...t,
      priceCents: t.priceCents || (p.price_cents > 0 ? centsText(p.price_cents) : ""),
      productCostCents: t.productCostCents || (p.cost_cents > 0 ? centsText(p.cost_cents) : ""),
    }));
  };

  const onSave = async () => {
    if (!name.trim()) { toast.error("Dê um nome para a avaliação antes de salvar."); return; }
    try {
      const id = await save.mutateAsync({
        id: currentId, name, productId, inputs, test, checklist: answers,
        manualStage: validation.stageRejected ? null : stage, criterion, period, nextAction: nextAction || gate.nextStep,
        gateDecision: gate.decision, validationStatus: validation.status,
      });
      setCurrentId(id);
      toast.success("Avaliação salva.");
    } catch {
      toast.error("Não foi possível salvar. Verifique se você tem permissão de edição neste projeto.");
    }
  };

  const onDelete = async () => {
    if (!currentId || !window.confirm("Excluir esta avaliação? O histórico dela também será apagado.")) return;
    try { await remove.mutateAsync(currentId); load(null); toast.success("Avaliação excluída."); }
    catch { toast.error("Não foi possível excluir a avaliação."); }
  };

  const fields = mode === "own" ? OWN_FIELDS : AFFILIATE_FIELDS;
  const signedIn = Boolean(projectId);

  return <AppShell>
    <main className="ninja-system-init ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <PageHeader eyebrow="NINJA AVALIAR · ROI GATE" title="Viabilidade e margem" description="Antes de investir em anúncios: quanto sobra por pedido, até quanto você pode pagar por venda e se o produto passou no checklist de validação." />

      <div className="ninja-panel mb-4 rounded-xl border border-white/10 px-4 py-3 text-xs leading-5 text-slate-300">
        <strong className="text-white">Como ler:</strong> todos os valores abaixo são <span className="font-semibold text-orange-200">ESTIMADO</span> — calculados a partir das hipóteses que você digita. Campos vazios não viram zero: aparecem como “não incluído” em cada fórmula. Impostos são estimativas e não substituem orientação de um contador. Nenhum resultado aqui garante vendas ou lucro.
      </div>

      {/* Saved assessments */}
      <section className="ninja-panel mb-4 grid gap-3 rounded-2xl p-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <label className="text-xs text-slate-400">Avaliação
          <select aria-label="Avaliação salva" className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={currentId ?? ""} disabled={!signedIn} onChange={(e) => load(saved.data?.find((r) => r.id === e.target.value) ?? null)}>
            <option value="">Nova avaliação</option>
            {(saved.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.name} — {GATE_LABEL[r.gateDecision] ?? r.gateDecision}</option>)}
          </select>
        </label>
        <label className="text-xs text-slate-400">Nome
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={name} maxLength={120} placeholder="Ex.: Curso de confeitaria — afiliado" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-xs text-slate-400">Produto do catálogo (opcional)
          <select aria-label="Produto vinculado" className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={productId ?? ""} disabled={!signedIn} onChange={(e) => linkProduct(e.target.value)}>
            <option value="">Nenhum</option>
            {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={() => load(null)} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200 hover:border-white/30">Nova</button>
          <button type="button" onClick={onSave} disabled={!signedIn || save.isPending} className="rounded-lg border border-[#FF0033]/60 bg-[#FF0033]/15 px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF0033]/25 disabled:opacity-50">{save.isPending ? "Salvando…" : "Salvar"}</button>
          {currentId ? <button type="button" onClick={onDelete} disabled={remove.isPending} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-300 hover:border-red-400/40">Excluir</button> : null}
        </div>
        {!signedIn && !project.isLoading ? <p className="text-xs text-slate-400 lg:col-span-4">A calculadora funciona sem conta. Para salvar avaliações, <Link to="/auth" className="text-red-300 underline">entre</Link> e tenha um projeto ativo.</p> : null}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_1fr]">
        {/* Hypotheses */}
        <section className="ninja-panel rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Hipóteses por pedido</h2>
            <div role="radiogroup" aria-label="Tipo de operação" className="flex rounded-lg border border-white/10 p-1 text-xs">
              {(["own", "affiliate"] as const).map((m) => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 ${mode === m ? "bg-[#FF0033]/20 text-white" : "text-slate-400"}`}>{m === "own" ? "Produto próprio" : "Afiliado"}</button>)}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">Moeda
              <select className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {["BRL", "USD", "EUR", "GBP", "MXN", "CAD"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-400">Evidência de demanda
              <select className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={evidence} onChange={(e) => setEvidence(e.target.value as ViabilityInputs["evidence"])}>
                <option value="nenhuma">Nenhuma registrada</option>
                <option value="estimada">Estimada (pesquisa, tendência)</option>
                <option value="observada">Observada (vendas ou cliques reais)</option>
              </select>
            </label>
            {[...fields, ...ACQ_FIELDS].map((f) => <NumberField key={f.key} field={f} value={text[f.key]} onChange={(v) => setText((t) => ({ ...t, [f.key]: v }))} />)}
          </div>
        </section>

        {/* Gate + metrics */}
        <section className="space-y-4">
          <article className={`ninja-panel rounded-2xl border-2 p-5 ${GATE_TONE[gate.decision]}`} aria-live="polite">
            <p className="text-[11px] font-semibold tracking-[.18em] text-slate-400">PORTÃO DE VIABILIDADE</p>
            <p className="mt-2 text-2xl font-semibold">{GATE_LABEL[gate.decision]}</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-300">{gate.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
            <p className="mt-3 text-sm text-white"><span className="text-slate-400">Próximo passo:</span> {gate.nextStep}</p>
          </article>
          {margin.ready ? <div className="grid gap-3 sm:grid-cols-2">{margin.metrics.map((m) => <MetricCard key={m.key} metric={m} money={money} />)}</div>
            : <p className="ninja-panel rounded-2xl p-5 text-sm text-slate-300">Preencha {margin.missingRequired.join(" e ")} para ver a margem.</p>}
        </section>
      </div>

      {/* Test results */}
      <section className="ninja-panel mt-4 rounded-2xl p-5">
        <h2 className="text-lg font-semibold text-white">Resultado do teste</h2>
        <p className="mt-1 text-xs text-slate-400">Registro manual do que aconteceu no teste. Só há decisão positiva ou negativa com pelo menos {MIN_TEST_ORDERS} pedidos, ou com gasto de {MIN_SPEND_IN_BREAK_EVEN_CPAS}× o CPA de equilíbrio sem vendas suficientes.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs text-slate-400">Situação
            <select className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={testStatus} onChange={(e) => setTestStatus(e.target.value as TestResults["status"])}>
              <option value="nao_iniciado">Não iniciado</option><option value="em_andamento">Em andamento</option><option value="encerrado">Encerrado</option>
            </select>
          </label>
          <NumberField field={{ key: "cpaCents", label: "Gasto em anúncios", kind: "money" }} value={testText.spend} onChange={(v) => setTestText((t) => ({ ...t, spend: v }))} />
          <NumberField field={{ key: "cpaCents", label: "Receita atribuída", kind: "money" }} value={testText.revenue} onChange={(v) => setTestText((t) => ({ ...t, revenue: v }))} />
          <label className="text-xs text-slate-400">Pedidos
            <input inputMode="numeric" className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={testText.orders} onChange={(e) => setTestText((t) => ({ ...t, orders: e.target.value.replace(/[^\d]/g, "") }))} />
          </label>
        </div>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <Stat label="Custo por pedido no teste" value={money(gate.observedCpaCents)} />
          <Stat label="ROAS do teste (receita ÷ gasto)" value={gate.observedRoas === null ? "—" : `${gate.observedRoas.toFixed(2)}x`} />
          <Stat label="Resultado estimado do teste" value={money(gate.estimatedTestResultCents)} hint="margem por pedido × pedidos − gasto. Faturamento não é lucro." />
        </div>
      </section>

      {/* Checklist */}
      <section className="ninja-panel mt-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Checklist de validação do produto</h2>
            <p className="mt-1 text-xs text-slate-400">{validation.answered} de {validation.total} respondidos. Itens marcados como críticos reprovam o produto quando a resposta é “Não”.</p>
          </div>
          <span className="rounded-full border border-white/15 px-3 py-1 text-sm font-semibold text-white">{VALIDATION_LABEL[validation.status]}</span>
        </div>
        <ol className="mt-4 grid gap-2 lg:grid-cols-2">
          {VALIDATION_CHECKLIST.map((item, idx) => <li key={item.id} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-black/25 p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-slate-200">{idx + 1}. {item.text}{item.critical ? <span className="ml-2 rounded border border-[#FF0033]/40 px-1.5 text-[10px] font-semibold text-red-200">CRÍTICO</span> : null}</span>
            <div role="radiogroup" aria-label={item.text} className="flex shrink-0 gap-1">
              {([["sim", "Sim"], ["nao", "Não"], ["nao_sei", "Não sei"]] as [ChecklistAnswer, string][]).map(([v, label]) => <button key={v} type="button" role="radio" aria-checked={answers[item.id] === v} onClick={() => setAnswers((a) => ({ ...a, [item.id]: a[item.id] === v ? undefined : v }))} className={`rounded-md border px-2.5 py-1 text-xs ${answers[item.id] === v ? (v === "sim" ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100" : v === "nao" ? "border-[#FF0033]/60 bg-[#FF0033]/15 text-red-100" : "border-white/30 bg-white/10 text-white") : "border-white/10 text-slate-400"}`}>{label}</button>)}
            </div>
          </li>)}
        </ol>
        {validation.blockers.length ? <p className="mt-3 text-sm text-red-200">Bloqueio: {validation.blockers.join(" · ")}</p> : null}
        {margin.ready && answers.margem !== (margin.contributionBeforeAdsCents! > 0 ? "sim" : "nao") ? <p className="mt-2 text-xs text-orange-200">Pela calculadora, a margem antes da publicidade é {margin.contributionBeforeAdsCents! > 0 ? "positiva" : "zero ou negativa"} — confira o item 8.</p> : null}
      </section>

      {/* Validation stage */}
      <section className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <article className="ninja-panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold text-white">Etapa e critério</h2>
          <p className="mt-1 text-xs text-slate-400">“Validado” não significa sucesso garantido: registre o que foi validado, com quais dados e em qual período.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">Etapa manual
              <select className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={stage ?? ""} onChange={(e) => setStage((e.target.value || null) as ManualStage | null)}>
                <option value="">Automática (pelo checklist)</option><option value="em_teste">Em teste</option><option value="validado_criterio">Validado para o critério definido</option><option value="suspenso">Suspenso</option>
              </select>
            </label>
            <label className="text-xs text-slate-400">Período observado
              <input className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={period} maxLength={120} placeholder="Ex.: 01/10 a 14/10" onChange={(e) => setPeriod(e.target.value)} />
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">Critério de validação
              <input className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={criterion} maxLength={500} placeholder="Ex.: 10 vendas com custo por pedido abaixo do equilíbrio" onChange={(e) => setCriterion(e.target.value)} />
            </label>
            <label className="text-xs text-slate-400 sm:col-span-2">Próxima ação
              <input className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" value={nextAction} maxLength={500} placeholder={gate.nextStep} onChange={(e) => setNextAction(e.target.value)} />
            </label>
          </div>
          {validation.stageRejected ? <p className="mt-3 text-sm text-orange-200" role="alert">{validation.stageRejected}</p> : null}
        </article>
        <HistoryPanel assessmentId={currentId} />
      </section>
    </main>
  </AppShell>;
}

function NumberField({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const invalid = value.trim() !== "" && parseDecimal(value) === null;
  return <label className="text-xs text-slate-400">
    {field.label}{field.required ? <span className="text-red-300"> *</span> : null}
    <div className="mt-1 flex items-center rounded-lg border border-white/10 bg-black/40 focus-within:border-[#FF0033]/50">
      {field.kind === "money" ? <span className="pl-3 text-slate-500">$</span> : null}
      <input inputMode="decimal" aria-invalid={invalid} className="w-full bg-transparent px-3 py-2 text-sm text-white outline-none" value={value} placeholder={field.kind === "money" ? "0,00" : "0"} onChange={(e) => onChange(e.target.value)} />
      {field.kind === "pct" ? <span className="pr-3 text-slate-500">%</span> : null}
    </div>
    {invalid ? <span className="mt-1 block text-red-300">Número inválido.</span> : field.hint ? <span className="mt-1 block text-slate-500">{field.hint}</span> : null}
  </label>;
}

function MetricCard({ metric, money }: { metric: Metric; money: (c: number | null) => string }) {
  const v = metric.value;
  const shown = v === null ? "—" : metric.unit === "money" ? money(v) : metric.unit === "pct" ? `${v.toFixed(2)}%` : metric.unit === "ratio" ? `${v.toFixed(2)}x` : String(v);
  const negative = v !== null && v < 0;
  return <article className="ninja-panel rounded-2xl p-4">
    <p className="text-xs text-slate-400">{metric.label}</p>
    <p className={`ninja-metric-value mt-2 font-mono text-2xl font-semibold ${negative ? "text-red-300" : "text-white"}`}>{shown}</p>
    <details className="mt-2 text-xs text-slate-400">
      <summary className="cursor-pointer text-slate-300">Fórmula</summary>
      <p className="mt-1">{metric.formula}</p>
      {metric.included.length ? <p className="mt-1"><span className="text-emerald-300">Incluído:</span> {metric.included.join(", ")}</p> : null}
      {metric.excluded.length ? <p className="mt-1"><span className="text-orange-200">Não incluído:</span> {metric.excluded.join(", ")}</p> : null}
    </details>
  </article>;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="rounded-xl border border-white/10 bg-black/25 p-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-mono text-lg text-white">{value}</p>{hint ? <p className="mt-1 text-[11px] text-slate-500">{hint}</p> : null}</div>;
}

function HistoryPanel({ assessmentId }: { assessmentId: string | null }) {
  const history = useViabilityHistory(assessmentId);
  return <article className="ninja-panel rounded-2xl p-5">
    <h2 className="text-lg font-semibold text-white">Histórico de mudanças</h2>
    {!assessmentId ? <p className="mt-2 text-sm text-slate-400">Salve a avaliação para registrar o histórico de decisões.</p>
      : history.isLoading ? <p className="mt-2 text-sm text-slate-400">Carregando…</p>
      : !history.data?.length ? <p className="mt-2 text-sm text-slate-400">Sem registros ainda.</p>
      : <ul className="mt-3 space-y-2 text-sm">{history.data.map((h) => <li key={h.id} className="rounded-lg border border-white/10 bg-black/25 px-3 py-2">
          <span className="text-slate-400">{new Date(h.changed_at).toLocaleString("pt-BR")}</span>
          <span className="block text-white">{GATE_LABEL[h.gate_decision as GateDecision] ?? h.gate_decision} · {VALIDATION_LABEL[h.validation_status as keyof typeof VALIDATION_LABEL] ?? h.validation_status}</span>
        </li>)}</ul>}
  </article>;
}
