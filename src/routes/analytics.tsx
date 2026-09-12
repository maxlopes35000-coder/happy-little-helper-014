import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/analytics")({ component: AnalyticsPage });

function AnalyticsPage() {
  const project = useCurrentProject();
  const metrics = useLiveMetrics(project.data?.projectId);

  const cards = [
    ["Receita", formatMoney(metrics.data?.revenueCents ?? 0)],
    ["Investimento", formatMoney(metrics.data?.spendCents ?? 0)],
    ["Lucro estimado", formatMoney(metrics.data?.profitCents ?? 0)],
    ["ROAS", (metrics.data?.roas ?? 0).toFixed(2)],
    ["Pedidos", String(metrics.data?.orders ?? 0)],
    ["Eventos", String(metrics.data?.events ?? 0)],
    ["Conversões rastreadas", String(metrics.data?.trackedConversions ?? 0)],
    ["Taxa de conversão", `${((metrics.data?.conversionRate ?? 0) * 100).toFixed(2)}%`],
  ];

  return <AppShell><main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA ANALYTICS" title="Métricas reais do negócio" description="Receita, investimento e eventos calculados a partir dos dados disponíveis no projeto atual." />
    {metrics.isLoading || project.isLoading ? <p className="mt-6 text-slate-400">Carregando métricas...</p> : null}
    {metrics.isError ? <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-red-200">Não foi possível carregar as métricas reais.</p> : null}
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label,value])=><article key={label} className="ninja-panel ninja-action rounded-2xl p-5"><p className="text-sm text-slate-400">{label}</p><p className="ninja-metric-value mt-3 text-2xl font-semibold text-white">{value}</p></article>)}</section>
    <section className="ninja-panel mt-6 rounded-2xl p-6"><h2 className="text-lg font-semibold text-white">Qualidade dos dados</h2><p className="mt-3 text-sm leading-6 text-slate-400">{metrics.data?.hasData ? "As métricas exibidas são calculadas com dados presentes nas tabelas do projeto." : "Ainda não existem dados suficientes para gerar análises históricas. O painel mostra zero em vez de inventar resultados."}</p></section>
    <section className="ninja-panel mt-6 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4"><div><span className="ninja-live">FLUXO DE DADOS</span><h2 className="mt-3 text-lg font-semibold text-white">Radar operacional</h2></div><span className="font-mono text-xs text-cyan-300">{metrics.data?.hasData ? "OBSERVANDO DADOS REAIS" : "AGUARDANDO SINAL"}</span></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-4">{["CAPTURA","PROCESSAMENTO","MÉTRICAS","DECISÃO"].map((step,index)=><div key={step} className="rounded-xl border border-cyan-300/10 bg-cyan-300/[.025] p-4"><p className="font-mono text-xs text-cyan-300/70">0{index+1}</p><p className="mt-2 text-sm font-medium text-slate-200">{step}</p></div>)}</div>
    </section>
  </main></AppShell>;
}