import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, BrainCircuit, CheckCircle2, Database, Info, Lightbulb, ListChecks, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { generateBusinessDiagnosis, type DiagnosisResult } from "../lib/ninja-ai-diagnosis.functions";
import type { DiagnosisFact, DiagnosisTone } from "../services/ninja-ai-diagnosis";

const TITLE = "Diagnóstico do negócio — Ninja AI";
const DESCRIPTION = "O Ninja AI lê os seus números reais do período e explica o que está indo bem, o que pede atenção e o próximo passo, citando a fonte de cada número.";

export const Route = createFileRoute("/diagnostico-ia")({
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
  component: DiagnosisPage,
});

const PERIODS = ["Hoje", "Ontem", "7 dias", "30 dias"] as const;
type Period = (typeof PERIODS)[number];

const TONE: Record<DiagnosisTone, { label: string; icon: React.ReactNode; cls: string }> = {
  positivo: { label: "Bom sinal", icon: <CheckCircle2 size={15} />, cls: "border-red-400/30 bg-red-500/[.07] text-red-200" },
  atencao: { label: "Atenção", icon: <AlertTriangle size={15} />, cls: "border-amber-400/30 bg-amber-500/[.07] text-amber-300" },
  risco: { label: "Risco", icon: <ShieldAlert size={15} />, cls: "border-amber-500/50 bg-amber-500/[.12] text-amber-200" },
  info: { label: "Informação", icon: <Info size={15} />, cls: "border-white/10 bg-white/[.03] text-slate-300" },
};

function FactChips({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {ids.map((id) => (
        <button key={id} type="button" onClick={() => onPick(id)} className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] text-slate-400 transition hover:border-red-400/40 hover:text-red-200" aria-label={`Ver o número ${id}`}>
          {id}
        </button>
      ))}
    </div>
  );
}

function FactsTable({ facts, highlight }: { facts: DiagnosisFact[]; highlight: string | null }) {
  if (!facts.length) return null;
  return (
    <article className="ninja-cyber-panel rounded-2xl p-4">
      <div className="flex items-center gap-2 text-slate-300"><Database size={14} className="text-red-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">Números usados</h2></div>
      <p className="mt-1 text-[10px] text-slate-500">Só dados reais do projeto. Demonstrações e estimativas ficam de fora.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[11px]">
          <thead className="text-[9px] uppercase tracking-wider text-slate-500"><tr className="border-b border-white/6"><th className="py-2 font-medium">Nº</th><th className="font-medium">O quê</th><th className="font-medium">Valor</th><th className="font-medium">De onde vem</th></tr></thead>
          <tbody>
            {facts.map((f) => (
              <tr key={f.id} id={`fato-${f.id}`} className={`border-t border-white/5 transition ${highlight === f.id ? "bg-red-500/[.08]" : ""}`}>
                <td className="py-2 font-mono text-slate-500">{f.id}</td>
                <td className="text-slate-300">{f.label}</td>
                <td className="font-semibold text-white">{f.value}</td>
                <td className="text-slate-500">{f.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function Gaps({ gaps }: { gaps: string[] }) {
  if (!gaps.length) return null;
  return (
    <ul className="mt-3 space-y-1.5">
      {gaps.map((g) => <li key={g} className="flex gap-2 text-[11px] text-slate-400"><Info size={12} className="mt-0.5 shrink-0 text-slate-500" />{g}</li>)}
    </ul>
  );
}

function DiagnosisPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const [period, setPeriod] = useState<Period>("30 dias");
  const [highlight, setHighlight] = useState<string | null>(null);
  const run = useServerFn(generateBusinessDiagnosis);
  const mutation = useMutation({
    mutationFn: async (): Promise<DiagnosisResult> => run({ data: { projectId: project!.projectId, period } }),
  });
  const result = mutation.data;
  const pick = (id: string) => {
    setHighlight(id);
    document.getElementById(`fato-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <AppShell>
      <main className="px-3 pb-12 pt-4 sm:px-5 lg:px-7">
        <PageHeader eyebrow="NINJA AI // DIAGNÓSTICOS" title="Diagnóstico do negócio" description="O Ninja AI lê os seus números reais e explica o que fazer agora. Cada conclusão mostra de qual número veio." />

        <section className="ninja-cyber-panel mt-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Período" className="inline-flex rounded-xl border border-white/8 bg-white/[.02] p-1">
              {PERIODS.map((p) => (
                <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)} className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${period === p ? "bg-gradient-to-br from-red-500 to-red-700 text-white shadow-[0_0_14px_rgba(255,0,51,.3)]" : "text-slate-500 hover:text-white"}`}>{p}</button>
              ))}
            </div>
            <button type="button" disabled={!project?.projectId || mutation.isPending} onClick={() => mutation.mutate()}
              className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-400/30 bg-red-500/[.1] px-4 text-xs font-semibold text-red-100 transition hover:bg-red-500/[.18] disabled:cursor-not-allowed disabled:opacity-50">
              {mutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <BrainCircuit size={14} />}
              {mutation.isPending ? "Analisando seus números…" : "Gerar diagnóstico"}
            </button>
          </div>
          {!projectLoading && !project?.projectId && <p className="mt-3 text-[11px] text-amber-300">Crie ou escolha um projeto para gerar o diagnóstico.</p>}
          <p className="mt-3 text-[10px] text-slate-500">Feito com IA a partir dos seus dados. Ela não inventa números: o que não tiver fonte é descartado. Confira antes de agir.</p>
        </section>

        {mutation.isError && <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/[.06] p-3 text-[12px] text-amber-200">Não foi possível gerar o diagnóstico agora. Tente de novo em instantes.</p>}

        {result?.status === "insufficient" && (
          <section className="ninja-cyber-panel mt-4 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-200"><Lightbulb size={16} className="text-red-300" /><h2 className="text-sm font-semibold">Dados insuficientes para um diagnóstico</h2></div>
            <p className="mt-2 text-[12px] text-slate-400">Ainda não há venda paga nem anúncio com investimento ou cliques neste período. A IA não foi acionada para não opinar sem base.</p>
            <Gaps gaps={result.gaps} />
            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              <Link to="/campaigns" className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-red-400/30">Registrar campanha</Link>
              <Link to="/sales" className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-red-400/30">Ver vendas</Link>
            </div>
          </section>
        )}

        {result?.status === "error" && (
          <section className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/[.06] p-4">
            <p className="text-[12px] text-amber-200">{result.message}</p>
          </section>
        )}

        {result?.status === "ok" && (
          <div className="mt-4 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
            <div className="space-y-3">
              <article className="ninja-cyber-panel rounded-2xl p-5">
                <div className="flex items-center gap-2 text-red-300"><Sparkles size={15} /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">Resumo do período · {period}</h2></div>
                <p className="mt-3 text-[14px] leading-6 text-slate-100">{result.diagnosis.summary}</p>
                <p className="mt-2 font-mono text-[9px] text-slate-600">Gerado em {new Date(result.generatedAt).toLocaleString("pt-BR")}</p>
              </article>

              <article className="ninja-cyber-panel rounded-2xl p-4">
                <div className="flex items-center gap-2 text-slate-300"><BrainCircuit size={14} className="text-red-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">O que os números mostram</h2></div>
                {!result.diagnosis.findings.length && <p className="mt-3 text-[11px] text-slate-500">Nenhum achado com fonte confirmada.</p>}
                <ul className="mt-3 space-y-3">
                  {result.diagnosis.findings.map((f, i) => {
                    const tone = TONE[f.tone];
                    return (
                      <li key={i} className="flex gap-3">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${tone.cls}`} title={tone.label}>{tone.icon}</span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-white">{f.title} <span className="ml-1 align-middle text-[9px] font-normal uppercase tracking-wider text-slate-500">{tone.label}</span></p>
                          <p className="text-[12px] leading-5 text-slate-400">{f.detail}</p>
                          <FactChips ids={f.factIds} onPick={pick} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>

              <FactsTable facts={result.facts} highlight={highlight} />
            </div>

            <div className="space-y-3">
              <article className="ninja-cyber-panel rounded-2xl p-4">
                <div className="flex items-center gap-2 text-slate-300"><ListChecks size={14} className="text-red-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">Próximos passos</h2></div>
                {!result.diagnosis.nextSteps.length && <p className="mt-3 text-[11px] text-slate-500">Nenhum passo com fonte confirmada.</p>}
                <ol className="mt-3 space-y-3">
                  {result.diagnosis.nextSteps.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-red-500/15 font-mono text-[10px] text-red-200">{i + 1}</span>
                      <div><p className="text-[12px] font-semibold text-white">{s.action}</p><p className="text-[11px] leading-4 text-slate-400">{s.reason}</p><FactChips ids={s.factIds} onPick={pick} /></div>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 text-[10px] text-slate-600">Nada é executado sozinho. Você decide e faz cada passo.</p>
              </article>

              {(result.diagnosis.missingData.length > 0 || result.gaps.length > 0) && (
                <article className="ninja-cyber-panel rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-slate-300"><Info size={14} className="text-amber-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">O que falta para uma leitura melhor</h2></div>
                  <Gaps gaps={[...result.gaps, ...result.diagnosis.missingData]} />
                </article>
              )}
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
