import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FlaskConical, Plus, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateLocalized } from "@/i18n/runtime";
import {
  dbErrorMessage, useAddManualResult, useCreateExperiment, useDeleteExperiment, useDeleteManualResult, useExperimentData, useUpdateExperiment,
  type ExperimentData, type ExperimentRow,
} from "../lib/automation-data";
import { REASON_LABEL, judge, sumCampaigns, sumManual, validateExperiment, validateManualResult, type ExperimentInput, type VariantTotals } from "../services/experiments";

const TITLE = "Experimentos A/B — NINJA PROMAX";
const DESCRIPTION = "Compare duas versões com amostra mínima e 95% de confiança. Sem evidência suficiente, nenhum vencedor é declarado.";

export const Route = createFileRoute("/experiments")({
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
  component: ExperimentsPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(2).replace(".", ",")}%`);
const int = (n: number) => n.toLocaleString("pt-BR");
const today = () => new Date().toISOString().slice(0, 10);

function ExperimentsPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const data = useExperimentData(projectId);
  const [creating, setCreating] = useState(false);
  const list = data.data?.experiments ?? [];

  return (
    <AppShell>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="AUTOMAÇÃO // EXPERIMENTOS" title="Experimentos A/B" description="Compare duas versões (duas campanhas reais ou números que você lança). Só existe vencedor quando as duas atingem a amostra mínima e a diferença tem 95% de confiança. Nada é aplicado sozinho." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">{data.isLoading ? "Carregando…" : `${list.length} teste(s) · ${list.filter((e) => e.status === "running").length} rodando`}</p>
              <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Novo teste</button>
            </div>
            {data.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar os testes.</p> : null}
            {data.data?.metricsTruncated ? <p className="text-xs text-orange-300">Muitos dias de números: a leitura foi cortada em 20.000 linhas, então o resultado das campanhas pode estar incompleto.</p> : null}
            {creating ? <ExperimentForm projectId={projectId} campaigns={data.data?.campaigns ?? []} onDone={() => setCreating(false)} /> : null}
            {!data.isLoading && !list.length && !creating && !data.isError ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum teste ainda. Exemplo: duas campanhas com anúncios diferentes, ou duas versões da página de vendas com números do seu site.</p>
            ) : null}
            <div className="space-y-4">
              {list.map((e) => <ExperimentCard key={e.id} projectId={projectId} e={e} data={data.data!} />)}
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function ExperimentForm({ projectId, campaigns, onDone }: { projectId: string; campaigns: ExperimentData["campaigns"]; onDone: () => void }) {
  const create = useCreateExperiment(projectId);
  const [f, setF] = useState<ExperimentInput>({ name: "", hypothesis: "", source: campaigns.length >= 2 ? "campaigns" : "manual", variant_a_label: "A", variant_b_label: "B", campaign_a_id: null, campaign_b_id: null, min_sample_per_variant: 100 });
  const [errors, setErrors] = useState<Partial<Record<keyof ExperimentInput, string>>>({});
  const err = (k: keyof ExperimentInput) => (errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  const pickCampaign = (side: "a" | "b", id: string) => {
    const name = campaigns.find((c) => c.id === id)?.name ?? (side === "a" ? "A" : "B");
    setF(side === "a" ? { ...f, campaign_a_id: id || null, variant_a_label: name.slice(0, 60) } : { ...f, campaign_b_id: id || null, variant_b_label: name.slice(0, 60) });
  };
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validateExperiment(f);
    setErrors(e);
    if (Object.keys(e).length) return;
    create.mutate({ ...f, name: f.name.trim(), hypothesis: f.hypothesis.trim() }, { onSuccess: () => { toast.success("Teste criado."); onDone(); }, onError: (er) => toast.error(dbErrorMessage(er)) });
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-red-400/20 bg-black/25 p-4 sm:p-5" aria-label="Novo teste">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Nome do teste<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} className={input} placeholder="Ex.: Vídeo curto x vídeo longo" />{err("name")}</label>
        <label className="block text-xs text-slate-300">Amostra mínima por versão<input type="number" min={30} value={f.min_sample_per_variant} onChange={(e) => setF({ ...f, min_sample_per_variant: Number(e.target.value) })} className={input} />{err("min_sample_per_variant")}</label>
      </div>
      <label className="block text-xs text-slate-300">Hipótese (o que você espera e por quê)<textarea rows={2} value={f.hypothesis} onChange={(e) => setF({ ...f, hypothesis: e.target.value })} maxLength={500} className={input} />{err("hypothesis")}</label>
      <fieldset className="text-xs text-slate-300">
        <legend className="mb-1">De onde vêm os números</legend>
        <div className="flex flex-wrap gap-2">
          <label className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 ${f.source === "campaigns" ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10"}`}><input type="radio" name="src" checked={f.source === "campaigns"} onChange={() => setF({ ...f, source: "campaigns" })} />Duas campanhas reais (cliques → conversões)</label>
          <label className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 ${f.source === "manual" ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10"}`}><input type="radio" name="src" checked={f.source === "manual"} onChange={() => setF({ ...f, source: "manual", campaign_a_id: null, campaign_b_id: null })} />Eu lanço os números (selo MANUAL)</label>
        </div>
      </fieldset>
      {f.source === "campaigns" ? (
        campaigns.length < 2 ? <p className="text-xs text-orange-300">O projeto precisa de pelo menos duas campanhas reais. Use "Eu lanço os números" ou cadastre campanhas.</p> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {(["a", "b"] as const).map((side) => (
              <label key={side} className="block text-xs text-slate-300">Versão {side.toUpperCase()}
                <select value={(side === "a" ? f.campaign_a_id : f.campaign_b_id) ?? ""} onChange={(e) => pickCampaign(side, e.target.value)} className={input}>
                  <option value="">Escolha a campanha…</option>
                  {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}{c.channel ? ` · ${c.channel}` : ""}</option>)}
                </select>
                {err(side === "a" ? "campaign_a_id" : "campaign_b_id")}
              </label>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-slate-300">Nome da versão A<input value={f.variant_a_label} onChange={(e) => setF({ ...f, variant_a_label: e.target.value })} maxLength={60} className={input} />{err("variant_a_label")}</label>
          <label className="block text-xs text-slate-300">Nome da versão B<input value={f.variant_b_label} onChange={(e) => setF({ ...f, variant_b_label: e.target.value })} maxLength={60} className={input} />{err("variant_b_label")}</label>
        </div>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={create.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">{create.isPending ? "Salvando…" : "Começar teste"}</button>
        <button type="button" onClick={onDone} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button>
      </div>
    </form>
  );
}

function ExperimentCard({ projectId, e, data }: { projectId: string; e: ExperimentRow; data: ExperimentData }) {
  const update = useUpdateExperiment(projectId);
  const del = useDeleteExperiment(projectId);
  const manualRows = useMemo(() => data.manual.filter((r) => r.experiment_id === e.id), [data.manual, e.id]);
  const totals = useMemo(() => {
    if (e.source === "manual") return { ...sumManual(manualRows), days: null as number | null };
    if (!e.campaign_a_id || !e.campaign_b_id) return null;
    return sumCampaigns(data.metrics, e.campaign_a_id, e.campaign_b_id, e.started_on, e.ended_on);
  }, [e, manualRows, data.metrics]);
  const verdict = totals ? judge(totals.A, totals.B, e.min_sample_per_variant) : null;
  const stamp = e.source === "manual" ? "MANUAL" : "OBSERVED";
  const label = (v: "A" | "B") => (v === "A" ? e.variant_a_label : e.variant_b_label);

  return (
    <article className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white"><FlaskConical size={16} className="text-red-400" />{e.name}</h2>
          <p className="mt-1 text-[11px] text-slate-500">{e.status === "running" ? "Rodando" : "Encerrado"} desde {formatDateLocalized(e.started_on)}{e.ended_on ? ` até ${formatDateLocalized(e.ended_on)}` : ""} · mínimo {int(e.min_sample_per_variant)} por versão · <span className="rounded border border-white/10 px-1">{stamp}</span>{totals && "days" in totals && totals.days !== null ? ` · ${totals.days} dia(s) com números` : ""}</p>
          {e.hypothesis ? <p className="mt-2 text-xs text-slate-300">Hipótese: {e.hypothesis}</p> : null}
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs ${verdict?.winner ? "border-emerald-400/40 text-emerald-300" : "border-white/10 text-slate-300"}`}>{verdict?.winner ? `Vencedor: ${label(verdict.winner)}` : "Sem vencedor"}</span>
      </div>

      {!totals ? <p className="mt-3 text-xs text-orange-300">Uma das campanhas foi apagada; não há como medir este teste.</p> : (
        <>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(["A", "B"] as const).map((v) => {
              const t: VariantTotals = totals[v];
              return (
                <div key={v} className={`rounded-xl border p-4 ${verdict?.winner === v ? "border-emerald-400/30" : "border-white/10"}`}>
                  <p className="text-xs text-slate-400">Versão {v} · {label(v)}</p>
                  <p className="mt-2 font-mono text-2xl text-white">{pct(v === "A" ? verdict!.rateA : verdict!.rateB)}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{int(t.conversions)} conversões em {int(t.sampleSize)} {e.source === "campaigns" ? "cliques" : "pessoas"}</p>
                  <div className="mt-2 h-1.5 rounded-full bg-white/5" aria-hidden><div className="h-1.5 rounded-full bg-red-500/70" style={{ width: `${Math.min(100, (t.sampleSize / e.min_sample_per_variant) * 100)}%` }} /></div>
                  <p className="mt-1 text-[10px] text-slate-500">{t.sampleSize >= e.min_sample_per_variant ? "Amostra mínima atingida" : `Faltam ${int(e.min_sample_per_variant - t.sampleSize)} para o mínimo`}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-400">Leitura: {REASON_LABEL[verdict!.reason]}.{verdict!.liftB !== null && verdict!.winner ? ` B ficou ${(verdict!.liftB * 100).toFixed(1).replace(".", ",")}% ${verdict!.liftB >= 0 ? "acima" : "abaixo"} de A.` : ""} Nada é mudado nas campanhas ou na página.</p>
        </>
      )}

      {e.source === "manual" ? <ManualResults projectId={projectId} e={e} rows={manualRows} /> : null}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-3">
        <button type="button" onClick={() => update.mutate({ id: e.id, status: e.status === "running" ? "finished" : "running" }, { onSuccess: () => toast.success(e.status === "running" ? "Teste encerrado." : "Teste reaberto."), onError: (er) => toast.error(dbErrorMessage(er)) })} className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:border-white/25">{e.status === "running" ? "Encerrar teste" : "Reabrir"}</button>
        <button type="button" onClick={() => { if (confirm(`Apagar o teste "${e.name}" e os números lançados nele?`)) del.mutate(e.id, { onSuccess: () => toast.success("Teste apagado."), onError: (er) => toast.error(dbErrorMessage(er)) }); }} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:border-red-400/40 hover:text-red-300"><Trash2 size={12} />Apagar</button>
      </div>
    </article>
  );
}

function ManualResults({ projectId, e, rows }: { projectId: string; e: ExperimentRow; rows: ExperimentData["manual"] }) {
  const add = useAddManualResult(projectId);
  const del = useDeleteManualResult(projectId);
  const [variant, setVariant] = useState<"A" | "B">("A");
  const [sample, setSample] = useState("");
  const [conv, setConv] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const s = Number(sample), c = Number(conv);
    const msg = validateManualResult(s, c);
    setError(msg);
    if (msg) return;
    add.mutate({ experiment_id: e.id, variant, sample_size: s, conversions: c, note: note.trim() || null }, {
      onSuccess: () => { setSample(""); setConv(""); setNote(""); toast.success("Números lançados."); },
      onError: (er) => toast.error(dbErrorMessage(er)),
    });
  };
  return (
    <div className="mt-4 rounded-xl border border-white/6 p-3">
      <p className="text-xs font-medium text-slate-200">Números lançados por você <span className="text-[10px] text-slate-500">(cada lançamento soma ao total da versão)</span></p>
      {e.status === "running" ? (
        <form onSubmit={submit} className="mt-2 grid gap-2 sm:grid-cols-[auto_1fr_1fr_1.5fr_auto] sm:items-end" aria-label="Lançar números">
          <label className="text-[11px] text-slate-400">Versão<select value={variant} onChange={(ev) => setVariant(ev.target.value as "A" | "B")} className={input}><option value="A">A · {e.variant_a_label}</option><option value="B">B · {e.variant_b_label}</option></select></label>
          <label className="text-[11px] text-slate-400">Pessoas (amostra)<input inputMode="numeric" value={sample} onChange={(ev) => setSample(ev.target.value)} className={input} /></label>
          <label className="text-[11px] text-slate-400">Conversões<input inputMode="numeric" value={conv} onChange={(ev) => setConv(ev.target.value)} className={input} /></label>
          <label className="text-[11px] text-slate-400">De onde veio (opcional)<input value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={200} className={input} placeholder="Ex.: relatório da plataforma, 01–07/11" /></label>
          <button type="submit" disabled={add.isPending} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">Lançar</button>
          {error ? <p role="alert" className="text-[11px] text-red-300 sm:col-span-5">{error}</p> : null}
        </form>
      ) : <p className="mt-1 text-[11px] text-slate-500">Teste encerrado: reabra para lançar mais números.</p>}
      {rows.length ? (
        <ul className="mt-2 space-y-1 text-[11px] text-slate-400">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded border border-white/5 px-2 py-1">
              <span>{formatDateLocalized(r.recorded_at)} · {r.variant} · {int(r.conversions)}/{int(r.sample_size)}{r.note ? ` · ${r.note}` : ""}</span>
              <button type="button" aria-label="Apagar lançamento" onClick={() => del.mutate(r.id, { onError: (er) => toast.error(dbErrorMessage(er)) })} className="text-slate-500 hover:text-red-300"><Trash2 size={11} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-2 text-[10px] text-slate-500">Hoje: {today().split("-").reverse().join("/")}. Esses números são digitados por você; o app não os confere.</p>
    </div>
  );
}
