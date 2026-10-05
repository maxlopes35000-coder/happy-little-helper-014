import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/finance")({ component: FinancePage });

function FinancePage() {
  const project = useCurrentProject();
  const metrics = useLiveMetrics(project.data?.projectId);
  const m = metrics.data;
  const estimatedFees = m?.feeCents ?? 0;
  const dataStatus = metrics.isLoading ? "Atualizando" : metrics.isError ? "Indisponível" : "Dados disponíveis";
  const margin = m && m.revenueCents > 0 ? m.profitCents / m.revenueCents : 0;
  const costPerOrder = m && m.orders > 0 ? m.spendCents / m.orders : 0;
  const cards = [
    ["Receita bruta", formatMoney(m?.revenueCents ?? 0)],
    ["Receita líquida", formatMoney(m?.netRevenueCents ?? 0)],
    ["Reembolsos", formatMoney(m?.refundedCents ?? 0)],
    ["Investimento em mídia", formatMoney(m?.mediaCostCents ?? 0)],
    ["Taxas conhecidas", formatMoney(estimatedFees)],
    ["Custos conhecidos", formatMoney(m?.totalKnownCostsCents ?? 0)],
    ["Lucro estimado", formatMoney(m?.profitCents ?? 0)],
    ["Margem", `${(margin * 100).toFixed(2)}%`],
    ["ROAS", `${(m?.roas ?? 0).toFixed(2)}x`],
    ["Pedidos", String(m?.orders ?? 0)],
    ["Custo médio por pedido", formatMoney(costPerOrder)],
    ["Custos / receita", m && m.revenueCents > 0 ? `${(((m.totalKnownCostsCents) / m.revenueCents) * 100).toFixed(2)}%` : "0.00%"],
  ];

  return <AppShell><main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA FINANCE" title="Finance & Profit Intelligence" description="Receita, investimento, custos e resultado calculados a partir dos dados reais disponíveis no projeto." />
    <div className="ninja-panel mt-3 rounded-xl border border-amber-400/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-amber-100"><strong>Transparência tributária:</strong> o país da conta de anúncio não altera a obrigação fiscal do usuário no país dele. O NINJA PROFIT gera relatório para uso com contador e não estrutura ocultação de receita.</div>
    <div className="ninja-panel mt-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm text-slate-300"><span>Status financeiro: <strong className="text-white">{dataStatus}</strong>. Valores ausentes não são inventados.</span><span className="ninja-live">FINANÇAS AO VIVO</span></div>
    {metrics.isLoading || project.isLoading ? <p className="mt-6 text-slate-400">Calculando resultados...</p> : null}
    {metrics.isError ? <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-red-200">Não foi possível calcular os resultados financeiros com os dados atuais.</p> : null}
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <article key={label} className="ninja-panel ninja-action rounded-2xl p-5"><p className="text-sm text-slate-400">{label}</p><p className="ninja-metric-value mt-3 text-2xl font-semibold text-white">{value}</p></article>)}</section>
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-sm text-slate-400">Pagos</p><p className="mt-3 text-2xl font-semibold text-white">{m?.paymentStatus.paid ?? 0}</p></article><article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-sm text-slate-400">Pendentes</p><p className="mt-3 text-2xl font-semibold text-white">{m?.paymentStatus.pending ?? 0}</p></article><article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-sm text-slate-400">Falhos</p><p className="mt-3 text-2xl font-semibold text-white">{m?.paymentStatus.failed ?? 0}</p></article><article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-sm text-slate-400">Cancelados</p><p className="mt-3 text-2xl font-semibold text-white">{m?.paymentStatus.canceled ?? 0}</p></article></section><section className="mt-6 grid gap-6 xl:grid-cols-2">
      <article className="ninja-panel rounded-2xl p-6"><h2 className="text-lg font-semibold text-white">Integridade financeira</h2><p className="mt-3 text-sm leading-6 text-slate-400">O painel calcula somente o que pode ser sustentado pelos dados existentes. Dados ausentes permanecem como zero e não são preenchidos artificialmente.</p></article>
      <article className="rounded-2xl border border-white/10 bg-white/[.02] p-6"><h2 className="text-lg font-semibold text-white">Próxima evolução</h2><p className="mt-3 text-sm leading-6 text-slate-400">A próxima camada desta etapa será detalhar reembolsos, pagamentos liquidados e resultados segmentados por produto e campanha.</p></article>
    </section>
  </main></AppShell>;
}