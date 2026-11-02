import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { OUTCOME_LABEL, TRIGGER_LABEL, durationLabel, mergeSyncLog, summarizeSync, type IntegrationAuditRow, type RadarCollectionRow, type SyncOutcome } from "../services/connection-health";

const TITLE = "Registros de sincronização — NINJA PROMAX";
const DESCRIPTION = "Histórico de cada coleta e sincronização: quando rodou, quantos registros trouxe e se deu erro.";

export const Route = createFileRoute("/sincronizacoes")({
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
  component: SyncLogPage,
});

const tone: Record<SyncOutcome, string> = { sucesso: "text-emerald-300 border-emerald-400/30", parcial: "text-orange-300 border-orange-400/30", erro: "text-red-200 border-red-400/40 bg-red-500/10", outro: "text-slate-300 border-white/15" };

function SyncLogPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const [filter, setFilter] = useState<SyncOutcome | "todos">("todos");
  const [origin, setOrigin] = useState<"todos" | "radar" | "conta">("todos");

  const radar = useQuery({
    queryKey: ["sync-log", "radar"],
    queryFn: async (): Promise<RadarCollectionRow[]> => {
      const { data, error } = await supabase.from("radar_collections").select("id,status,started_at,finished_at,rows_written,error,trigger,radar_sources(name)").order("started_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as unknown as RadarCollectionRow[];
    },
  });
  const audit = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["sync-log", "audit", projectId],
    queryFn: async (): Promise<IntegrationAuditRow[]> => {
      const { data, error } = await supabase.from("integration_audit_logs").select("id,provider_id,action,outcome,created_at,safe_metadata").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as unknown as IntegrationAuditRow[];
    },
  });

  const log = useMemo(() => mergeSyncLog(radar.data ?? [], audit.data ?? []), [radar.data, audit.data]);
  const [nowMs] = useState(() => Date.now());
  const day = summarizeSync(log, nowMs - 86400000);
  const visible = log.filter((e) => (filter === "todos" || e.outcome === filter) && (origin === "todos" || e.origin === origin));

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="INTEGRAÇÕES // REGISTROS" title="Registros de sincronização" description="Cada coleta das fontes do Radar e cada ação nas suas contas conectadas, do jeito que foram gravadas. Nada é escondido quando dá erro." />
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Últimas 24 horas">
            {([["Rodaram (24h)", day.total], ["Deram certo", day.sucesso], ["Parciais", day.parcial], ["Deram erro", day.erro]] as const).map(([l, v]) => (
              <div key={l} className="rounded-xl border border-white/8 bg-black/25 p-4"><p className="text-[11px] text-slate-400">{l}</p><p className="mt-2 font-mono text-2xl text-white">{radar.isLoading ? "…" : v}</p></div>
            ))}
          </section>

          <div className="flex flex-wrap gap-2 text-xs">
            <select value={origin} onChange={(e) => setOrigin(e.target.value as typeof origin)} aria-label="Origem" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-white">
              <option value="todos">Todas as origens</option><option value="radar">Fontes do Radar</option><option value="conta">Contas conectadas</option>
            </select>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Resultado" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-white">
              <option value="todos">Todos os resultados</option>
              {(Object.keys(OUTCOME_LABEL) as SyncOutcome[]).map((k) => <option key={k} value={k}>{OUTCOME_LABEL[k]}</option>)}
            </select>
          </div>

          {radar.isError ? <p role="alert" className="text-xs text-red-300">Não foi possível ler as coletas do Radar (não verificado).</p> : null}
          {audit.isError ? <p role="alert" className="text-xs text-red-300">Não foi possível ler os registros das contas conectadas (não verificado).</p> : null}
          {!projectId ? <p className="text-xs text-slate-500">Selecione um projeto para ver também os registros das suas contas conectadas.</p> : null}
          {!radar.isLoading && !log.length && !radar.isError ? <p className="rounded-lg border border-dashed border-white/10 p-5 text-sm text-slate-400">Nenhuma sincronização registrada ainda.</p> : null}

          <div className="overflow-x-auto rounded-2xl border border-white/8 bg-black/25">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="text-slate-500"><tr><th className="p-3 font-normal">Quando</th><th className="font-normal">Fonte</th><th className="font-normal">O quê</th><th className="font-normal">Quem pediu</th><th className="font-normal">Registros</th><th className="font-normal">Duração</th><th className="font-normal">Resultado</th></tr></thead>
              <tbody>
                {visible.slice(0, 200).map((e) => (
                  <tr key={e.id} className="border-t border-white/5 align-top text-slate-200">
                    <td className="whitespace-nowrap p-3">{formatDateTimeLocalized(e.at)}</td>
                    <td className="py-3">{e.source}</td>
                    <td className="py-3">{e.action}{e.detail ? <p className="mt-1 max-w-[280px] text-[10px] text-orange-200">{e.detail.slice(0, 160)}</p> : null}</td>
                    <td className="py-3 text-slate-400">{e.trigger ? TRIGGER_LABEL[e.trigger] ?? e.trigger : "—"}</td>
                    <td className="py-3 font-mono">{e.rows ?? "—"}</td>
                    <td className="py-3 text-slate-400">{durationLabel(e.at, e.finishedAt) ?? "—"}</td>
                    <td className="py-3 pr-3"><span className={`rounded-full border px-2 py-0.5 text-[10px] ${tone[e.outcome]}`}>{OUTCOME_LABEL[e.outcome]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">A coleta automática de hora em hora só roda no site publicado. Para coletar agora, use <Link to="/radar" search={{ aba: "fontes" } as never} className="underline">Radar → Fontes e saúde</Link>.</p>
        </div>
      </main>
    </AppShell>
  );
}
