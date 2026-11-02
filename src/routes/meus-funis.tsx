import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { FUNNEL_EVENT_CAP, dbErrorMessage, useCustomFunnels, useDeleteFunnel, useFunnelEvents, useSaveFunnel, useSeenEventNames, type CustomFunnelRow } from "../lib/automation-data";
import { SUGGESTED_EVENTS, biggestDrop, computeCustomFunnel, normalizeSteps, validateSteps, type FunnelStepDef } from "../services/custom-funnels";

const TITLE = "Meus funis — NINJA PROMAX";
const DESCRIPTION = "Monte o seu funil com as etapas que importam para você e veja quantas pessoas passam por cada uma, na ordem certa.";

export const Route = createFileRoute("/meus-funis")({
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
  component: MyFunnelsPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(1).replace(".", ",")}%`);
const DEFAULT_STEPS: FunnelStepDef[] = [
  { label: "Visitou a página", event_name: "page_view", url_contains: null },
  { label: "Deixou o contato", event_name: "lead", url_contains: null },
  { label: "Começou a compra", event_name: "checkout_start", url_contains: null },
];

function MyFunnelsPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const funnels = useCustomFunnels(projectId);
  const seen = useSeenEventNames(projectId);
  const [editing, setEditing] = useState<CustomFunnelRow | "new" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = funnels.data ?? [];
  const selected = list.find((f) => f.id === selectedId) ?? list[0] ?? null;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="AUTOMAÇÃO // MEUS FUNIS" title="Meus funis" description="Escolha as etapas e a ordem. Uma pessoa só conta numa etapa se passou pela anterior antes. Os números vêm das visitas rastreadas no seu site; demonstração fica de fora." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
            <aside className="space-y-3">
              <button type="button" onClick={() => setEditing("new")} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Novo funil</button>
              {funnels.isError ? <p role="alert" className="text-sm text-red-200">Não foi possível carregar os funis.</p> : null}
              {!funnels.isLoading && !list.length && !funnels.isError ? <p className="rounded-lg border border-dashed border-white/10 p-4 text-xs text-slate-400">Nenhum funil montado. O funil padrão de vendas continua em <Link to="/funnels" className="text-red-300 underline">Dados → Funil</Link>.</p> : null}
              <ul className="space-y-2">
                {list.map((f) => (
                  <li key={f.id}>
                    <button type="button" aria-pressed={selected?.id === f.id} onClick={() => { setSelectedId(f.id); setEditing(null); }} className={`w-full rounded-xl border p-3 text-left ${selected?.id === f.id ? "border-red-400/50 bg-red-500/10" : "border-white/8 hover:border-white/20"}`}>
                      <p className="text-sm font-medium text-white">{f.name}</p>
                      <p className="text-[11px] text-slate-500">{f.steps.length} etapas · últimos {f.window_days} dias</p>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            <section>
              {editing ? (
                <FunnelEditor key={editing === "new" ? "new" : editing.id} projectId={projectId} initial={editing === "new" ? null : editing} seen={seen.data ?? []} onDone={(id) => { setEditing(null); if (id) setSelectedId(id); }} />
              ) : selected ? (
                <FunnelView projectId={projectId} funnel={selected} onEdit={() => setEditing(selected)} />
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Crie um funil para ver por onde as pessoas passam e onde desistem.</div>
              )}
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function FunnelView({ projectId, funnel, onEdit }: { projectId: string; funnel: CustomFunnelRow; onEdit: () => void }) {
  const del = useDeleteFunnel(projectId);
  const ev = useFunnelEvents(projectId, funnel.steps.map((s) => s.event_name), funnel.window_days);
  const result = useMemo(() => (ev.data ? computeCustomFunnel(funnel.steps, ev.data.events) : null), [ev.data, funnel.steps]);
  const drop = result ? biggestDrop(result) : null;
  const max = result?.steps[0]?.people || 1;

  return (
    <article className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">{funnel.name}</h2>
          <p className="text-[11px] text-slate-500">Últimos {funnel.window_days} dias · visitas rastreadas <span className="rounded border border-white/10 px-1">OBSERVED</span></p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:border-white/25"><Pencil size={12} />Editar</button>
          <button type="button" onClick={() => { if (confirm(`Apagar o funil "${funnel.name}"? As visitas não são apagadas.`)) del.mutate(funnel.id, { onSuccess: () => toast.success("Funil apagado."), onError: (e) => toast.error(dbErrorMessage(e)) }); }} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:border-red-400/40 hover:text-red-300"><Trash2 size={12} />Apagar</button>
        </div>
      </div>

      {ev.isError ? <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível ler as visitas; o funil fica não verificado.</p> : null}
      {ev.isLoading ? <p className="mt-4 text-sm text-slate-500">Lendo visitas…</p> : null}
      {ev.data?.truncated ? <p className="mt-3 text-xs text-orange-300">Leitura cortada em {FUNNEL_EVENT_CAP.toLocaleString("pt-BR")} visitas: diminua o período para um número completo.</p> : null}

      {result ? (
        <>
          {!result.measured ? (
            <p className="mt-4 rounded-lg border border-dashed border-white/10 p-4 text-sm text-slate-400">Não medida: ninguém fez a primeira etapa ("{funnel.steps[0]?.label ?? ""}") neste período. O funil enche quando o código de rastreamento estiver no seu site. <Link to="/track" className="text-red-300 underline">Ver rastreamento</Link></p>
          ) : null}
          <ol className="mt-4 space-y-2">
            {result.steps.map((s, i) => (
              <li key={i} className={`rounded-xl border p-3 ${drop === i ? "border-orange-400/40" : "border-white/8"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm text-white"><span className="mr-2 font-mono text-xs text-slate-500">{i + 1}</span>{s.label} <span className="text-[10px] text-slate-500">({funnel.steps[i]?.event_name}{funnel.steps[i]?.url_contains ? ` · endereço contém "${funnel.steps[i]?.url_contains}"` : ""})</span></p>
                  <p className="font-mono text-lg text-white">{result.measured ? s.people.toLocaleString("pt-BR") : "—"}</p>
                </div>
                <div className="mt-2 h-2 rounded-full bg-white/5" aria-hidden><div className="h-2 rounded-full bg-red-500/70" style={{ width: result.measured ? `${(s.people / max) * 100}%` : "0%" }} /></div>
                {i > 0 ? <p className="mt-1 text-[11px] text-slate-400">Da etapa anterior: {pct(s.fromPrevious)} · do início: {pct(s.fromFirst)}{s.dropped ? ` · ${s.dropped.toLocaleString("pt-BR")} desistiram aqui` : ""}{drop === i ? " — maior perda do funil" : ""}</p> : null}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[11px] text-slate-500">{result.consideredEvents.toLocaleString("pt-BR")} visitas consideradas{result.excludedNoId ? ` · ${result.excludedNoId} sem identificação ficaram de fora` : ""}{result.excludedDemo ? ` · ${result.excludedDemo} de demonstração ficaram de fora` : ""}.</p>
        </>
      ) : null}
    </article>
  );
}

function FunnelEditor({ projectId, initial, seen, onDone }: { projectId: string; initial: CustomFunnelRow | null; seen: string[]; onDone: (id?: string) => void }) {
  const save = useSaveFunnel(projectId);
  const [name, setName] = useState(initial?.name ?? "");
  const [windowDays, setWindowDays] = useState(initial?.window_days ?? 30);
  const [steps, setSteps] = useState<FunnelStepDef[]>(initial?.steps ?? DEFAULT_STEPS);
  const [error, setError] = useState<string | null>(null);
  const options = [...new Set([...seen, ...SUGGESTED_EVENTS])];
  const setStep = (i: number, patch: Partial<FunnelStepDef>) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => { const a = steps[i], b = steps[i + d]; if (!a || !b) return; const n = [...steps]; n[i] = b; n[i + d] = a; setSteps(n); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeSteps(steps);
    const msg = validateSteps(name, norm, windowDays);
    setError(msg);
    if (msg) return;
    save.mutate({ ...(initial ? { id: initial.id } : {}), name: name.trim(), window_days: windowDays, steps: norm }, {
      onSuccess: () => { toast.success("Funil salvo."); onDone(initial?.id); },
      onError: (er) => toast.error(dbErrorMessage(er)),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-red-400/20 bg-black/25 p-4 sm:p-5" aria-label={initial ? "Editar funil" : "Novo funil"}>
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <label className="block text-xs text-slate-300">Nome do funil<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={input} placeholder="Ex.: Página de vendas do curso" /></label>
        <label className="block text-xs text-slate-300">Período
          <select value={windowDays} onChange={(e) => setWindowDays(Number(e.target.value))} className={input}>
            {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>Últimos {d} dias</option>)}
          </select>
        </label>
      </div>
      <datalist id="funnel-events">{options.map((o) => <option key={o} value={o} />)}</datalist>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="grid gap-2 rounded-xl border border-white/8 p-3 sm:grid-cols-[24px_1fr_1fr_1fr_auto] sm:items-end">
            <span className="font-mono text-xs text-slate-500 sm:pb-2">{i + 1}</span>
            <label className="text-[11px] text-slate-400">Nome da etapa<input value={s.label} onChange={(e) => setStep(i, { label: e.target.value })} maxLength={60} className={input} /></label>
            <label className="text-[11px] text-slate-400">Evento rastreado<input list="funnel-events" value={s.event_name} onChange={(e) => setStep(i, { event_name: e.target.value.toLowerCase() })} maxLength={60} className={input} /></label>
            <label className="text-[11px] text-slate-400">Endereço contém (opcional)<input value={s.url_contains ?? ""} onChange={(e) => setStep(i, { url_contains: e.target.value })} maxLength={200} className={input} placeholder="/oferta" /></label>
            <div className="flex gap-1">
              <button type="button" aria-label="Subir etapa" disabled={i === 0} onClick={() => move(i, -1)} className="rounded border border-white/10 p-1.5 text-slate-300 disabled:opacity-30"><ArrowUp size={12} /></button>
              <button type="button" aria-label="Descer etapa" disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="rounded border border-white/10 p-1.5 text-slate-300 disabled:opacity-30"><ArrowDown size={12} /></button>
              <button type="button" aria-label="Remover etapa" disabled={steps.length <= 2} onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="rounded border border-white/10 p-1.5 text-slate-400 hover:text-red-300 disabled:opacity-30"><X size={12} /></button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" disabled={steps.length >= 8} onClick={() => setSteps([...steps, { label: "", event_name: "", url_contains: null }])} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-40"><Plus size={12} />Adicionar etapa</button>
      <p className="text-[11px] text-slate-500">{seen.length ? `Eventos já vistos no seu site: ${seen.slice(0, 12).join(", ")}.` : "Seu site ainda não enviou nenhum evento; as sugestões são os nomes usados pelo código de rastreamento do app."}</p>
      {error ? <p role="alert" className="text-xs text-red-300">{error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">{save.isPending ? "Salvando…" : "Salvar funil"}</button>
        <button type="button" onClick={() => onDone()} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button>
      </div>
    </form>
  );
}
