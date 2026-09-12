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
    ["Eventos", String(metrics.data?.events ?? 0)],\n    ["Conversões rastreadas", String(metrics.data?.trackedConversions ?? 0)],\n    ["Taxa de conversão", `${((metrics.data?.conversionRate ?? 0) * 100).toFixed(2)}%`],
  ];

  return <AppShell><main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA ANALYTICS" title="Métricas reais do negócio" description="Receita, investimento e eventos calculados a partir dos dados disponíveis no projeto atual." />
    {metrics.isLoading || project.isLoading ? <p className="mt-6 text-slate-400">Carregando métricas...</p> : null}
    {metrics.isError ? <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-red-200">Não foi possível carregar as métricas reais.</p> : null}
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label,value])=><article key={label} className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-3 text-2xl font-semibold text-white">{value}</p></article>)}</section>
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.02] p-6"><h2 className="text-lg font-semibold text-white">Qualidade dos dados</h2><p className="mt-3 text-sm leading-6 text-slate-400">{metrics.data?.hasData ? "As métricas exibidas são calculadas com dados presentes nas tabelas do projeto." : "Ainda não existem dados suficientes para gerar análises históricas. O painel mostra zero em vez de inventar resultados."}</p></section>
  </main></AppShell>;
}