import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ErrorDetailsBox } from "../components/ui/ErrorDetailsBox";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/reports")({ head: () => contentHead("Relatórios do projeto", "Relatórios e integridade dos dados disponíveis no projeto."), component: ReportsPage });

function ReportsPage() {
  const project = useCurrentProject();
  const metrics = useLiveMetrics(project.data?.projectId);
  const data = metrics.data;
  const hasData = Boolean(data?.hasData);

  const rows = [
    ["Receita", formatMoney(data?.revenueCents ?? 0)],
    ["Investimento", formatMoney(data?.spendCents ?? 0)],
    ["Lucro calculado", formatMoney(data?.profitCents ?? 0)],
    ["ROAS", (data?.roas ?? 0).toFixed(2)],
    ["Pedidos", String(data?.orders ?? 0)],
    ["Eventos", String(data?.events ?? 0)],
    ["Conversões rastreadas", String(data?.trackedConversions ?? 0)],
    ["Taxa de conversão", `${(data?.conversionRate ?? 0).toFixed(2)}%`],
  ];

  return (
    <AppShell>
      <main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA REPORTS"
          title="Central de Relatórios"
          description="Relatórios calculados a partir dos dados observados no projeto atual. Nenhum resultado é inventado quando a fonte está vazia."
        />

        {metrics.isLoading || project.isLoading ? (
          <section className="ninja-panel mt-6 rounded-2xl p-6" role="status">Carregando dados reais do projeto...</section>
        ) : null}

        {metrics.isError ? (
          <section className="mt-6"><ErrorDetailsBox input={{ action: "carregar os dados do relatório", error: metrics.error }} onRetry={() => void metrics.refetch()} /></section>
        ) : null}

        {!metrics.isLoading && !metrics.isError ? (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {rows.map(([label, value]) => (
                <article key={label} className="ninja-panel rounded-2xl p-5">
                  <p className="text-xs uppercase tracking-[.16em] text-slate-500">{label}</p>
                  <p className="ninja-metric-value mt-3 text-2xl font-semibold text-white">{value}</p>
                  <p className="mt-2 text-[10px] text-red-300">{hasData ? "OBSERVADO" : "DADOS INSUFICIENTES"}</p>
                </article>
              ))}
            </section>

            <section className="ninja-panel mt-6 rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[.2em] text-red-300">EVIDÊNCIA</p>
                  <h2 className="mt-2 text-lg font-semibold text-white">Integridade do relatório</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                    {hasData
                      ? "Os valores acima foram calculados com registros disponíveis nas fontes de dados do projeto."
                      : "Dados insuficientes para conclusão. O relatório permanece zerado até existirem registros observados."}
                  </p>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-[10px] text-slate-300">
                  {hasData ? "FONTE: DADOS DO PROJETO" : "FONTE: NENHUMA"}
                </span>
              </div>
            </section>

            <section className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ["Performance", "Receita, investimento, lucro e ROAS"],
                ["Conversão", "Pedidos, eventos e conversões rastreadas"],
                ["Qualidade", "Evidência e disponibilidade da fonte"],
              ].map(([title, description]) => (
                <article key={title} className="ninja-panel rounded-2xl p-5">
                  <h2 className="font-semibold text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
                </article>
              ))}
            </section>
          </>
        ) : null}
      </main>
    </AppShell>
  );
}
