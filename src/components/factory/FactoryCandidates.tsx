import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { analyzeCandidate } from "@/lib/product-factory.functions";
import { factoryErrorMessage, factoryKey, useCandidates, useSaveRights, useUpdateCandidate, type CandidateRow } from "@/lib/product-factory-data";
import { RIGHTS_CLASSES, RIGHTS_LABEL, LICENSED_CLASSES, evaluateRights, validateRightsInput, type RightsClass, type RightsEvidence } from "@/services/product-rights";
import { VERDICT_LABEL, type AnalysisResult, type Verdict } from "@/services/product-intelligence";
import { sourceById } from "@/services/product-sources";
import { Field, KindTag, Ok, Panel, btn, btnPrimary, input } from "./factory-ui";
import { money, toCents, toNum } from "./factory-format";

const STATUS_LABEL: Record<string, string> = { encontrado: "Encontrado", em_analise: "Em análise", aguardando_direitos: "Aguardando direitos", aprovado: "Aprovado", arquivado: "Arquivado" };
const VERDICT_TONE: Record<Verdict, string> = { promissora: "text-emerald-300", mais_dados: "text-slate-300", teste_limitado: "text-sky-300", risco_elevado: "text-orange-300", nao_recomendado: "text-red-300" };

export function FactoryCandidates({ projectId, onCreate }: { projectId: string; onCreate: (c: CandidateRow) => void }) {
  const list = useCandidates(projectId);
  const [filter, setFilter] = useState("ativos");
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => (list.data ?? []).filter((c) => (filter === "ativos" ? c.status !== "arquivado" : filter === "todos" ? true : c.status === filter)), [list.data, filter]);
  if (list.isLoading) return <p className="text-sm text-slate-500">Carregando…</p>;
  if (list.isError) return <p className="text-sm text-orange-300">Não foi possível ler os candidatos (não verificado). Tente recarregar.</p>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {([["ativos", "Ativos"], ["todos", "Todos"], ...Object.entries(STATUS_LABEL)] as [string, string][]).map(([k, l]) => (
          <button key={k} className={`rounded-full border px-3 py-1 text-xs ${filter === k ? "border-red-400/50 text-white" : "border-white/10 text-slate-400"}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {!rows.length ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum candidato aqui. Use a aba Caçador para buscar ou cadastrar.</p> : rows.map((c) => {
        const rv = evaluateRights(c.rights);
        return (
          <div key={c.id} className="rounded-xl border border-white/10 bg-[#0D0E12]">
            <button className="flex w-full flex-wrap items-center gap-3 p-4 text-left" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{c.title}</p>
                <p className="text-xs text-slate-500">{sourceById(c.source_id)?.name ?? c.source_id} · {c.format} · {new Date(c.collected_at).toLocaleDateString("pt-BR")} · <KindTag kind={c.confidence} /></p>
              </div>
              <span className={`rounded px-2 py-0.5 text-[11px] ${rv.canSell ? "bg-emerald-500/10 text-emerald-300" : "bg-orange-500/10 text-orange-300"}`}>{RIGHTS_LABEL[(c.rights?.rights_class ?? "unknown") as RightsClass]}</span>
              {c.analysis ? <span className={`text-xs ${VERDICT_TONE[c.analysis.verdict as Verdict] ?? ""}`}>{VERDICT_LABEL[c.analysis.verdict as Verdict]}</span> : <span className="text-xs text-slate-500">sem análise</span>}
              <span className="text-xs text-slate-400">{STATUS_LABEL[c.status] ?? c.status}</span>
            </button>
            {open === c.id ? <CandidateDetail projectId={projectId} c={c} onCreate={onCreate} /> : null}
          </div>
        );
      })}
    </div>
  );
}

function CandidateDetail({ projectId, c, onCreate }: { projectId: string; c: CandidateRow; onCreate: (c: CandidateRow) => void }) {
  const upd = useUpdateCandidate(projectId);
  return (
    <div className="space-y-4 border-t border-white/5 p-4">
      <div className="grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
        {c.source_url ? <a className="inline-flex items-center gap-1 text-red-300 underline" href={c.source_url} target="_blank" rel="noopener noreferrer nofollow">Abrir página de origem <ExternalLink className="h-3 w-3" /></a> : <span className="text-slate-500">Sem endereço de origem</span>}
        <span>Preço visto: {money(c.observed_price_cents, c.currency)}</span>
        <span>Nicho: {c.niche ?? "—"} · Público: {c.audience ?? "—"}</span>
        <span>País/idioma: {c.country ?? "—"} / {c.language ?? "—"} · Modelo: {c.distribution_model ?? "—"}</span>
      </div>
      {c.description ? <p className="text-sm text-slate-400">{c.description}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <RightsForm projectId={projectId} c={c} />
        <AnalysisForm c={c} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => onCreate(c)}>Criar produto original a partir desta oportunidade</button>
        {c.status !== "arquivado" ? <button className={btn} onClick={() => upd.mutate({ id: c.id, status: "arquivado" }, { onError: (e) => toast.error(factoryErrorMessage(e)) })}>Arquivar</button> : <button className={btn} onClick={() => upd.mutate({ id: c.id, status: "encontrado" })}>Reativar</button>}
      </div>
      <p className="text-xs text-slate-500">“Criar produto original” usa este candidato só como referência de mercado: a IA escreve conteúdo novo e não recebe o material de terceiros.</p>
    </div>
  );
}

function RightsForm({ projectId, c }: { projectId: string; c: CandidateRow }) {
  const save = useSaveRights(projectId);
  const locked = c.source_id === "drive_de_pobre";
  const [f, setF] = useState<RightsEvidence>({ rights_class: (c.rights?.rights_class ?? "unknown") as RightsClass, holder: c.rights?.holder ?? "", origin: c.rights?.origin ?? "", url: c.rights?.url ?? c.source_url ?? "", license_doc_url: c.rights?.license_doc_url ?? "", can_modify: c.rights?.can_modify ?? false, can_distribute: c.rights?.can_distribute ?? false, can_resell: c.rights?.can_resell ?? false, restrictions: c.rights?.restrictions ?? "", valid_until: c.rights?.valid_until ?? "", confirmed: c.rights?.confirmed ?? false });
  const errs = validateRightsInput(f);
  const verdict = evaluateRights(c.rights);
  const licensed = LICENSED_CLASSES.includes(f.rights_class);
  return (
    <Panel title="Direitos de uso">
      <ul className="mb-3 space-y-1">
        <Ok ok>Analisar como referência: permitido</Ok>
        <Ok ok={verdict.canModify}>Modificar</Ok>
        <Ok ok={verdict.canSell}>Vender</Ok>
      </ul>
      {verdict.reasons.length ? <ul className="mb-3 space-y-1 text-xs text-orange-200">{verdict.reasons.map((r) => <li key={r}>• {r}</li>)}</ul> : null}
      {locked ? <p className="mb-3 text-xs text-orange-200">Fonte com coleta bloqueada e sem licença publicada. Só fica como referência; para vender algo nesse tema, crie um produto original.</p> : null}
      <Field label="Classificação"><select className={input} value={f.rights_class} onChange={(e) => setF({ ...f, rights_class: e.target.value as RightsClass })}>{RIGHTS_CLASSES.map((r) => <option key={r} value={r} disabled={locked && r !== "unknown" && r !== "protected" && r !== "free_no_resale"}>{RIGHTS_LABEL[r]}</option>)}</select></Field>
      {f.rights_class === "own_content" ? <p className="mt-2 text-xs text-slate-500">Conteúdo próprio vale para algo que você mesmo criou. Para produtos novos, use a aba Criar.</p> : null}
      {licensed ? (
        <div className="mt-3 grid gap-3">
          <Field label="Titular dos direitos"><input className={input} value={f.holder ?? ""} onChange={(e) => setF({ ...f, holder: e.target.value })} /></Field>
          <Field label="Documento da licença (https)"><input className={input} value={f.license_doc_url ?? ""} onChange={(e) => setF({ ...f, license_doc_url: e.target.value })} placeholder="https://" />{errs.license_doc_url ? <span className="text-[11px] text-orange-300">{errs.license_doc_url}</span> : null}</Field>
          <div className="flex flex-wrap gap-4 text-sm text-slate-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(f.can_modify)} onChange={(e) => setF({ ...f, can_modify: e.target.checked })} /> Pode modificar</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(f.can_distribute)} onChange={(e) => setF({ ...f, can_distribute: e.target.checked })} /> Pode distribuir</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(f.can_resell)} onChange={(e) => setF({ ...f, can_resell: e.target.checked })} /> Pode revender</label>
          </div>
          <Field label="Restrições da licença"><textarea className={`${input} min-h-16`} value={f.restrictions ?? ""} maxLength={1000} onChange={(e) => setF({ ...f, restrictions: e.target.value })} /></Field>
          <Field label="Válida até (opcional)"><input type="date" className={input} value={f.valid_until ?? ""} onChange={(e) => setF({ ...f, valid_until: e.target.value })} />{errs.valid_until ? <span className="text-[11px] text-orange-300">{errs.valid_until}</span> : null}</Field>
          <label className="flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={Boolean(f.confirmed)} onChange={(e) => setF({ ...f, confirmed: e.target.checked })} /> Li o documento da licença e confirmo que ele permite o uso marcado acima.</label>
        </div>
      ) : null}
      <button className={`${btn} mt-3`} disabled={save.isPending || Object.keys(errs).length > 0} onClick={() => save.mutate({ candidateId: c.id, ...f }, { onSuccess: () => toast.success("Direitos salvos."), onError: (e) => toast.error(factoryErrorMessage(e)) })}>Salvar direitos</button>
    </Panel>
  );
}

function AnalysisForm({ c }: { c: CandidateRow }) {
  const qc = useQueryClient();
  const analyze = useServerFn(analyzeCandidate);
  const [f, setF] = useState({ path: "original" as "original" | "revenda", term: c.niche ?? "", country: c.country ?? "BR", useAds: false, useAi: true, mode: "own" as "own" | "affiliate", currency: c.currency ?? "BRL", price: c.observed_price_cents != null ? (c.observed_price_cents / 100).toFixed(2) : "", cost: "", commission: "", fee: "", feeFixed: "", tax: "", refund: "", competitors: "", positioning: "", differentiation: "", buyer: c.audience ?? "", problem: "", transformation: "" });
  const [busy, setBusy] = useState(false);
  const result = c.analysis?.result;
  async function run() {
    setBusy(true);
    try {
      const r = await analyze({ data: {
        candidateId: c.id, path: f.path, term: f.term || null, country: f.country.trim() ? f.country.toUpperCase() : null, useGoogleAds: f.useAds, useAiAudience: f.useAi,
        economics: { mode: f.mode, currency: f.currency.toUpperCase(), priceCents: toCents(f.price), productCostCents: toCents(f.cost), commissionPct: toNum(f.commission), shippingCents: null, paymentFeePct: toNum(f.fee), paymentFeeFixedCents: toCents(f.feeFixed), taxPct: toNum(f.tax), refundRatePct: toNum(f.refund), otherCostsCents: null },
        competition: { competitorsObserved: f.competitors.trim() ? Math.max(0, Math.round(Number(f.competitors))) : null, positioning: f.positioning || null, differentiation: f.differentiation || null },
        audience: { buyer: f.buyer || null, problem: f.problem || null, transformation: f.transformation || null, objections: [] },
      } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      if (r.googleMessage) toast.warning(`Google Ads: ${r.googleMessage}`);
      if (r.aiMessage) toast.warning(`Público: ${r.aiMessage}`);
      toast.success(`Análise: ${r.result.verdictLabel}`);
      qc.invalidateQueries({ queryKey: ["product-factory"] });
    } catch { toast.error("A análise falhou. Tente de novo."); } finally { setBusy(false); }
  }
  return (
    <Panel title="Análise de oportunidade">
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Caminho"><select className={input} value={f.path} onChange={(e) => setF({ ...f, path: e.target.value as "original" | "revenda" })}><option value="original">Criar produto original no tema</option><option value="revenda">Revender este produto (exige licença)</option></select></Field>
        <Field label="Termo de busca"><input className={input} value={f.term} maxLength={80} onChange={(e) => setF({ ...f, term: e.target.value })} /></Field>
        <Field label="País"><input className={input} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value.slice(0, 2) })} /></Field>
        <Field label="Modelo"><select className={input} value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as "own" | "affiliate" })}><option value="own">Produto próprio</option><option value="affiliate">Afiliado (comissão)</option></select></Field>
        <Field label={`Preço planejado (${f.currency})`}><input className={input} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
        <Field label="Moeda"><input className={input} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase().slice(0, 3) })} /></Field>
        {f.mode === "affiliate" ? <Field label="Comissão (%)"><input className={input} value={f.commission} onChange={(e) => setF({ ...f, commission: e.target.value })} /></Field> : <Field label="Custo por venda"><input className={input} value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} placeholder="0,00" /></Field>}
        <Field label="Taxa de pagamento (%)"><input className={input} value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} /></Field>
        <Field label="Taxa fixa por venda"><input className={input} value={f.feeFixed} onChange={(e) => setF({ ...f, feeFixed: e.target.value })} /></Field>
        <Field label="Impostos (%)"><input className={input} value={f.tax} onChange={(e) => setF({ ...f, tax: e.target.value })} /></Field>
        <Field label="Reembolso esperado (%)"><input className={input} value={f.refund} onChange={(e) => setF({ ...f, refund: e.target.value })} /></Field>
        <Field label="Concorrentes que você viu"><input className={input} value={f.competitors} onChange={(e) => setF({ ...f, competitors: e.target.value })} placeholder="em branco = contar candidatos parecidos" /></Field>
      </div>
      <Field label="Seu diferencial"><input className={input} value={f.differentiation} maxLength={600} onChange={(e) => setF({ ...f, differentiation: e.target.value })} /></Field>
      <Field label="Problema que o público quer resolver (em branco = hipótese da IA)"><input className={input} value={f.problem} maxLength={500} onChange={(e) => setF({ ...f, problem: e.target.value })} /></Field>
      <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-300">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.useAds} onChange={(e) => setF({ ...f, useAds: e.target.checked })} /> Google Ads</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.useAi} onChange={(e) => setF({ ...f, useAi: e.target.checked })} /> Hipóteses de público pela IA</label>
      </div>
      <button className={`${btnPrimary} mt-3`} disabled={busy} onClick={run}>{busy ? "Analisando…" : "Analisar"}</button>
      {result ? <AnalysisView r={result} at={c.analysis!.created_at} /> : null}
    </Panel>
  );
}

function AnalysisView({ r, at }: { r: AnalysisResult; at: string }) {
  return (
    <div className="mt-4 space-y-3 border-t border-white/5 pt-3">
      <p className={`text-base font-semibold ${VERDICT_TONE[r.verdict]}`}>{r.verdictLabel}</p>
      <p className="text-xs text-slate-500">Analisado em {new Date(at).toLocaleString("pt-BR")}. Próximo passo: {r.nextStep}</p>
      <ul className="space-y-1 text-sm text-slate-300">{r.reasons.map((x) => <li key={x}>• {x}</li>)}</ul>
      <div className="space-y-1">
        {r.answers.map((a) => <div key={a.q} className="text-sm"><span className="text-slate-400">{a.q}</span> <KindTag kind={a.kind} /> <span className="text-slate-200">{a.a}</span></div>)}
      </div>
      {r.scenarios.length ? (
        <table className="w-full text-xs">
          <thead><tr className="text-left text-slate-500"><th>Cenário</th><th>Preço</th><th>Contribuição</th><th>Conversão p/ empatar</th></tr></thead>
          <tbody>{r.scenarios.map((s) => <tr key={s.key} className="text-slate-300"><td>{s.label}</td><td>{(s.priceCents / 100).toFixed(2)}</td><td>{s.contributionCents == null ? "—" : (s.contributionCents / 100).toFixed(2)}</td><td>{s.breakEvenConversionPct == null ? "—" : `${s.breakEvenConversionPct.toFixed(1)}%`}</td></tr>)}</tbody>
        </table>
      ) : null}
      <p className="text-xs text-slate-400">Orçamento de teste: {r.suggestedTestBudgetCents == null ? "—" : (r.suggestedTestBudgetCents / 100).toFixed(2)} · {r.testBudgetBasis}</p>
      {r.missing.length ? <details className="text-xs text-slate-400"><summary className="cursor-pointer">Dados que faltam ({r.missing.length})</summary><ul className="mt-1 list-disc pl-4">{r.missing.map((m) => <li key={m}>{m}</li>)}</ul></details> : null}
      <details className="text-xs text-slate-400"><summary className="cursor-pointer">Evidências ({r.evidence.length})</summary><ul className="mt-1 space-y-1">{r.evidence.map((e, i) => <li key={i}><KindTag kind={e.kind} /> {e.label}: {e.value} <span className="text-slate-600">— {e.source}</span></li>)}</ul></details>
    </div>
  );
}
