import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ExternalLink, Plus, ShieldAlert, ShieldCheck, ShieldQuestion, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { TrendingNowBlock } from "../components/radar/TrendingNowBlock";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { incomeErrorMessage, useDeleteIncomeOpportunity, useIncomeOpportunities, useSaveIncomeOpportunity, type IncomeOpportunity } from "../lib/income-data";
import {
  KIND_LABEL,
  RED_FLAGS,
  RISK_LABEL,
  STATUS_LABEL,
  canApprove,
  evaluateRisk,
  validateDraft,
  type FlagAnswer,
  type OpportunityDraft,
  type OpportunityKind,
  type OpportunityStatus,
  type RiskLevel,
} from "../services/income-discovery";

const TITLE = "Oportunidades de renda — NINJA PROMAX";
const DESCRIPTION = "Registre programas de afiliados, marketplaces e outras oportunidades e passe cada uma por um checklist contra golpes antes de investir tempo ou dinheiro.";

export const Route = createFileRoute("/oportunidades-renda")({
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
  component: IncomeDiscoveryPage,
});

const EMPTY: OpportunityDraft = { name: "", kind: "afiliado", sourceUrl: "", commissionText: "", payoutTerms: "", notes: "", status: "investigar", flags: {} };

const RISK_VIEW: Record<RiskLevel, { Icon: typeof ShieldCheck; cls: string }> = {
  nao_avaliado: { Icon: ShieldQuestion, cls: "border-white/15 text-slate-300" },
  baixo: { Icon: ShieldCheck, cls: "border-emerald-400/30 text-emerald-300" },
  atencao: { Icon: AlertTriangle, cls: "border-orange-400/30 text-orange-300" },
  alto: { Icon: ShieldAlert, cls: "border-red-400/40 text-red-300" },
};

const ANSWERS: Array<{ value: FlagAnswer; label: string }> = [
  { value: "sim", label: "Sim" },
  { value: "nao", label: "Não" },
  { value: "nao_sei", label: "Não sei" },
];

function IncomeDiscoveryPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const list = useIncomeOpportunities(projectId);
  const save = useSaveIncomeOpportunity(projectId);
  const remove = useDeleteIncomeOpportunity(projectId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<OpportunityDraft>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [statusFilter, setStatusFilter] = useState<OpportunityStatus | "todas">("todas");
  const [kindFilter, setKindFilter] = useState<OpportunityKind | "todos">("todos");
  const [search, setSearch] = useState("");

  const risk = evaluateRisk(draft.flags);
  const errors = validateDraft(draft);
  const hasErrors = Object.keys(errors).length > 0;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data ?? []).filter((o) =>
      (statusFilter === "todas" || o.status === statusFilter) &&
      (kindFilter === "todos" || o.kind === kindFilter) &&
      (!q || o.name.toLowerCase().includes(q) || o.notes.toLowerCase().includes(q)));
  }, [list.data, statusFilter, kindFilter, search]);

  const counts = useMemo(() => {
    const c: Record<OpportunityStatus, number> = { investigar: 0, em_analise: 0, aprovada: 0, descartada: 0 };
    for (const o of list.data ?? []) c[o.status] += 1;
    return c;
  }, [list.data]);

  const set = <K extends keyof OpportunityDraft>(key: K, value: OpportunityDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setFlag = (key: string, value: FlagAnswer) => setDraft((d) => {
    const flags = { ...d.flags, [key]: value };
    const next = { ...d, flags };
    if (next.status === "aprovada" && !canApprove(evaluateRisk(flags).level)) next.status = "em_analise";
    return next;
  });

  const startNew = () => { setEditingId(null); setDraft(EMPTY); setTouched(false); };
  const edit = (o: IncomeOpportunity) => {
    setEditingId(o.id);
    setDraft({ name: o.name, kind: o.kind, sourceUrl: o.sourceUrl, commissionText: o.commissionText, payoutTerms: o.payoutTerms, notes: o.notes, status: o.status, flags: o.flags });
    setTouched(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (hasErrors) return;
    try {
      const saved = await save.mutateAsync({ ...draft, id: editingId });
      setEditingId(saved.id);
      toast.success(`Oportunidade salva · ${RISK_LABEL[saved.riskLevel]}`);
    } catch (err) {
      toast.error(incomeErrorMessage(err));
    }
  };

  const del = async (o: IncomeOpportunity) => {
    if (!window.confirm(`Excluir "${o.name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await remove.mutateAsync(o.id);
      if (editingId === o.id) startNew();
      toast.success("Oportunidade excluída.");
    } catch (err) {
      toast.error(incomeErrorMessage(err));
    }
  };

  const showError = (k: keyof OpportunityDraft) => (touched && errors[k] ? <p className="mt-1 text-[11px] text-red-300" role="alert">{errors[k]}</p> : null);
  const RiskIcon = RISK_VIEW[risk.level].Icon;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="RADAR DE MERCADO // OPORTUNIDADES DE RENDA" title="Descoberta de oportunidades" description="Registre as oportunidades que você encontrou e passe cada uma pelo checklist contra golpes. A NINJA não inventa programas nem comissões: tudo aqui é o que a fonte informa, com o link para conferir." />

        <div className="mb-5"><TrendingNowBlock title="Radar de oportunidades" /></div>

        {!projectId ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto para registrar oportunidades. <Link to="/auth" className="text-red-300 underline">Entrar</Link></div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[1fr_1.05fr]">
            <section aria-label="Lista de oportunidades" className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(STATUS_LABEL) as OpportunityStatus[]).map((s) => (
                  <button key={s} type="button" onClick={() => setStatusFilter(statusFilter === s ? "todas" : s)} aria-pressed={statusFilter === s}
                    className={`rounded-xl border p-3 text-left transition ${statusFilter === s ? "border-red-400/50 bg-red-500/10" : "border-white/8 bg-black/25 hover:border-white/20"}`}>
                    <p className="text-lg font-semibold text-white">{counts[s]}</p>
                    <p className="text-[11px] text-slate-400">{STATUS_LABEL[s]}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou observação" aria-label="Buscar oportunidades"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as OpportunityKind | "todos")} aria-label="Filtrar por tipo"
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                  <option value="todos">Todos os tipos</option>
                  {(Object.keys(KIND_LABEL) as OpportunityKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                </select>
                <button type="button" onClick={startNew} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={15} />Nova</button>
              </div>

              {list.isLoading ? <p className="text-sm text-slate-500">Carregando oportunidades…</p> : null}
              {list.error ? <p role="alert" className="text-sm text-red-300">Não foi possível carregar a lista agora.</p> : null}
              {!list.isLoading && !list.error && !visible.length ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-6 text-center">
                  <p className="text-sm text-slate-300">{list.data?.length ? "Nenhuma oportunidade com esses filtros." : "Nenhuma oportunidade registrada ainda."}</p>
                  <p className="mt-1 text-xs text-slate-500">Encontrou um programa de afiliados ou outra forma de renda? Registre ao lado e responda o checklist.</p>
                </div>
              ) : null}

              <ul className="space-y-2">
                {visible.map((o) => {
                  const v = RISK_VIEW[o.riskLevel];
                  return (
                    <li key={o.id} className={`rounded-xl border bg-white/[.02] p-4 ${editingId === o.id ? "border-red-400/40" : "border-white/8"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <button type="button" onClick={() => edit(o)} className="min-w-0 text-left">
                          <p className="text-[10px] tracking-[.14em] text-slate-500">{KIND_LABEL[o.kind].toUpperCase()} · {STATUS_LABEL[o.status].toUpperCase()}</p>
                          <p className="mt-1 truncate font-semibold text-white">{o.name}</p>
                          {o.commissionText ? <p className="mt-1 truncate text-xs text-slate-400">Comissão informada pela fonte: {o.commissionText}</p> : null}
                        </button>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] ${v.cls}`}><v.Icon size={12} />{RISK_LABEL[o.riskLevel]}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/6 pt-2 text-[11px] text-slate-500">
                        <span>Atualizado em {formatDateTimeLocalized(o.updatedAt)}</span>
                        {o.sourceUrl ? <a href={o.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-red-300 hover:text-white"><ExternalLink size={11} />fonte</a> : <span>sem link da fonte</span>}
                        <button type="button" onClick={() => edit(o)} className="text-slate-300 hover:text-white">Editar</button>
                        <button type="button" onClick={() => del(o)} disabled={remove.isPending} className="inline-flex items-center gap-1 text-slate-400 hover:text-red-300 disabled:opacity-50"><Trash2 size={11} />Excluir</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <form onSubmit={submit} noValidate aria-label={editingId ? "Editar oportunidade" : "Nova oportunidade"} className="space-y-4 rounded-2xl border border-white/8 bg-black/25 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-white">{editingId ? "Editar oportunidade" : "Nova oportunidade"}</h2>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${RISK_VIEW[risk.level].cls}`} aria-live="polite"><RiskIcon size={14} />{RISK_LABEL[risk.level]}</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-slate-300 sm:col-span-2">Nome
                  <input value={draft.name} onChange={(e) => set("name", e.target.value)} maxLength={140} aria-invalid={Boolean(touched && errors.name)}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="Ex.: Programa de afiliados da loja X" />
                  {showError("name")}
                </label>
                <label className="block text-xs text-slate-300">Tipo
                  <select value={draft.kind} onChange={(e) => set("kind", e.target.value as OpportunityKind)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                    {(Object.keys(KIND_LABEL) as OpportunityKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                  </select>
                </label>
                <label className="block text-xs text-slate-300">Situação
                  <select value={draft.status} onChange={(e) => set("status", e.target.value as OpportunityStatus)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                    {(Object.keys(STATUS_LABEL) as OpportunityStatus[]).map((s) => (
                      <option key={s} value={s} disabled={s === "aprovada" && !canApprove(risk.level)}>{STATUS_LABEL[s]}{s === "aprovada" && !canApprove(risk.level) ? " (complete o checklist)" : ""}</option>
                    ))}
                  </select>
                  {showError("status")}
                </label>
                <label className="block text-xs text-slate-300 sm:col-span-2">Link da fonte (página oficial do programa)
                  <input value={draft.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} inputMode="url" aria-invalid={Boolean(touched && errors.sourceUrl)}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="https://" />
                  {showError("sourceUrl")}
                </label>
                <label className="block text-xs text-slate-300">Comissão informada pela fonte
                  <input value={draft.commissionText} onChange={(e) => set("commissionText", e.target.value)} maxLength={200}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="Ex.: 8% por venda aprovada" />
                  {showError("commissionText")}
                </label>
                <label className="block text-xs text-slate-300">Prazo e forma de pagamento
                  <input value={draft.payoutTerms} onChange={(e) => set("payoutTerms", e.target.value)} maxLength={300}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="Ex.: 30 dias após a venda, por Pix" />
                  {showError("payoutTerms")}
                </label>
              </div>

              <fieldset className="rounded-xl border border-white/8 p-4">
                <legend className="px-1 text-xs font-semibold tracking-[.12em] text-red-300">CHECKLIST CONTRA GOLPES</legend>
                <p className="mb-3 text-[11px] text-slate-500">Responda as 9 perguntas. Um único "Sim" crítico marca risco alto; "Não sei" deixa a oportunidade sem avaliação até você conferir.</p>
                <div className="space-y-3">
                  {RED_FLAGS.map((f) => (
                    <div key={f.key} role="radiogroup" aria-label={f.question} className="rounded-lg border border-white/6 bg-white/[.015] p-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs text-slate-200">{f.question}</p>
                        {f.severity === "critico" ? <span className="shrink-0 rounded border border-red-400/30 px-1.5 py-0.5 font-mono text-[9px] text-red-300">CRÍTICO</span> : null}
                      </div>
                      <div className="mt-2 flex gap-2">
                        {ANSWERS.map((a) => {
                          const active = draft.flags[f.key] === a.value;
                          return <button key={a.value} type="button" role="radio" aria-checked={active} onClick={() => setFlag(f.key, a.value)}
                            className={`rounded-md border px-2.5 py-1 text-[11px] transition ${active ? (a.value === "sim" ? "border-red-400/60 bg-red-500/15 text-red-200" : "border-white/40 bg-white/10 text-white") : "border-white/10 text-slate-400 hover:border-white/25"}`}>{a.label}</button>;
                        })}
                      </div>
                      {draft.flags[f.key] === "sim" ? <p className="mt-2 text-[11px] text-orange-300">{f.why}</p> : null}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-slate-500">{risk.pending.length ? `${risk.pending.length} ${risk.pending.length === 1 ? "pergunta sem resposta definitiva" : "perguntas sem resposta definitiva"}.` : "Checklist completo."}</p>
              </fieldset>

              <label className="block text-xs text-slate-300">Observações
                <textarea value={draft.notes} onChange={(e) => set("notes", e.target.value)} rows={3} maxLength={2000}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="O que você conferiu, dúvidas, próximos passos" />
                {showError("notes")}
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={save.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">{save.isPending ? "Salvando…" : "Salvar oportunidade"}</button>
                {editingId ? <button type="button" onClick={startNew} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:border-white/25">Cancelar edição</button> : null}
                {draft.kind === "afiliado" || draft.kind === "produto_fisico" ? <Link to="/viabilidade" className="text-xs text-red-300 underline-offset-2 hover:underline">Calcular a margem por venda →</Link> : null}
              </div>
              {touched && hasErrors ? <p role="alert" className="text-xs text-red-300">Corrija os campos destacados para salvar.</p> : null}
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
