import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { PlatformHealthPanel } from "../components/diagnostics/PlatformHealthPanel";
import { useCurrentProject } from "../lib/ninja-data";
import { useDiagnosticReadings } from "../lib/diagnostics-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { VERDICT_LABEL, VERDICT_ORDER, buildDiagnosis, type Verdict } from "../services/system-diagnostics";

const TITLE = "Saúde da plataforma — NINJA PROMAX";
const DESCRIPTION = "O que está falhando agora na plataforma e como ajustar: globo, coletas do Radar, integrações e o estado de cada tela.";

export const Route = createFileRoute("/diagnostico")({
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
  component: DiagnosticsPage,
});

const TONE: Record<Verdict, string> = {
  com_dados: "border-emerald-400/30 text-emerald-300",
  sem_registros: "border-white/15 text-slate-300",
  nao_verificado: "border-red-400/40 text-red-300",
  sem_tabela: "border-white/10 text-slate-400",
  demonstracao: "border-orange-400/40 text-orange-300",
  em_breve: "border-white/10 text-slate-500",
};

function DiagnosticsPage() {
  const projectQuery = useCurrentProject();
  const project = projectQuery.data;
  const noProject = projectQuery.isSuccess && !project;
  const readings = useDiagnosticReadings(project?.projectId, project?.organizationId);
  const [filter, setFilter] = useState<Verdict | "todas">("todas");
  const { screens, counts } = useMemo(() => buildDiagnosis(readings.data?.readings ?? []), [readings.data]);
  const loaded = Boolean(readings.data);
  const visible = screens.filter((s) => filter === "todas" || s.verdict === filter);
  const notVerified = useMemo(
    () => (loaded ? screens.filter((s) => s.verdict === "nao_verificado").map((s) => ({ label: `${s.moduleLabel} · ${s.tabLabel}`, href: s.href })) : null),
    [loaded, screens],
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="NINJA QUALITY GATE" title="Saúde da plataforma" description="O que está falhando agora, o que precisa de você e o que já funciona — cada item com o caminho para ajustar. Nada aparece como pronto sem leitura feita agora." />

        {noProject ? <p className="rounded-xl border border-orange-400/30 bg-orange-500/5 px-4 py-3 text-xs text-orange-200">Sua conta ainda não tem projeto, então não há registros para ler. <Link to="/onboarding" className="underline">Concluir a configuração inicial</Link></p> : null}

        <PlatformHealthPanel projectId={project?.projectId} hasProject={projectQuery.isError ? null : projectQuery.isSuccess ? Boolean(project) : null} screensNotVerified={notVerified} />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] text-slate-400">
          <div>
            <h2 className="text-base font-semibold text-white">Estado de cada tela</h2>
            <p>{project ? `Projeto: ${project.projectName}` : noProject ? "Nenhum projeto ainda" : "Carregando projeto…"}{readings.data ? ` · lido em ${formatDateTimeLocalized(readings.data.readAt)}` : ""}</p>
          </div>
          <button type="button" onClick={() => readings.refetch()} disabled={readings.isFetching || !project} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-50"><RefreshCw size={12} className={readings.isFetching ? "animate-spin" : ""} />{readings.isFetching ? "Lendo…" : "Ler de novo"}</button>
        </div>

        {readings.error ? <p role="alert" className="text-xs text-red-300">Não foi possível ler o estado das telas agora.</p> : null}

        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" aria-label="Resumo por situação">
          {VERDICT_ORDER.map((v) => (
            <button key={v} type="button" onClick={() => setFilter(filter === v ? "todas" : v)} aria-pressed={filter === v}
              className={`rounded-xl border bg-black/25 p-4 text-left transition ${filter === v ? "border-red-400/50 bg-red-500/10" : "border-white/8 hover:border-white/20"}`}>
              <p className="text-[11px] text-slate-400">{VERDICT_LABEL[v]}</p>
              <p className="mt-2 font-mono text-lg text-white">{loaded || v === "em_breve" || v === "demonstracao" || v === "sem_tabela" ? counts[v] : "—"}</p>
            </button>
          ))}
        </section>

        <p className="text-[11px] leading-5 text-slate-500">"Pronta, sem registros ainda" quer dizer que a tela funciona e só espera os seus dados. "Teste automático" indica que existe um arquivo de teste para as regras da tela; não substitui o uso real. Telas em <span className="text-orange-300">Demonstração</span> mostram exemplos e ainda não guardam dados seus.</p>

        <section className="rounded-2xl border border-white/8 bg-black/25" aria-label="Telas">
          <div className="flex items-center justify-between gap-3 border-b border-white/6 px-5 py-3">
            <h2 className="text-base font-semibold text-white">Telas {filter !== "todas" ? `· ${VERDICT_LABEL[filter]}` : ""}</h2>
            {filter !== "todas" ? <button type="button" onClick={() => setFilter("todas")} className="text-xs text-slate-400 hover:text-white">Ver todas</button> : null}
          </div>
          {!loaded && readings.isLoading ? <p className="px-5 py-4 text-xs text-slate-500">Lendo as tabelas do projeto…</p> : null}
          <ul className="divide-y divide-white/5">
            {visible.map((s) => (
              <li key={s.key} className="grid gap-2 px-5 py-3 md:grid-cols-[1.2fr_.9fr_1.4fr] md:items-start">
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500">{s.moduleLabel}</p>
                  {s.href ? <Link to={s.href} className="text-sm text-white hover:text-red-200">{s.tabLabel}</Link> : <p className="text-sm text-slate-300">{s.tabLabel}</p>}
                </div>
                <div>
                  <span className={`inline-block rounded-md border px-2 py-0.5 text-[11px] ${TONE[s.verdict]}`}>{!loaded && s.spec?.tables.length && s.verdict === "nao_verificado" ? (noProject ? "Sem projeto" : "Lendo…") : VERDICT_LABEL[s.verdict]}</span>
                </div>
                <div className="space-y-1 text-[11px] text-slate-400">
                  {s.spec?.tables.length && s.status !== "soon" ? (
                    <p>{s.totalRecords !== null ? `${s.totalRecords} registro${s.totalRecords === 1 ? "" : "s"}` : "Registros não lidos"}{s.latestAt ? ` · último em ${formatDateTimeLocalized(s.latestAt)}` : ""}</p>
                  ) : null}
                  {s.readings.some((r) => r.error) ? <p className="text-red-300">Falha ao ler os dados desta tela: a tabela pode não existir ou o acesso foi negado.</p> : null}
                  {s.status !== "soon" ? <p>{s.spec?.tests.length ? `Teste automático: ${s.spec.tests.length} arquivo${s.spec.tests.length === 1 ? "" : "s"}` : "Sem teste automático"}</p> : null}
                  {s.spec?.note && s.status !== "soon" ? <p className="text-slate-500">{s.spec.note}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
