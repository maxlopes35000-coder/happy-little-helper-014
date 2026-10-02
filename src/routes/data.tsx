import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { DenseDataControlRoom } from "../components/modules/DenseDataControlRoom";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/data")({
  head: () => ({
    meta: [
      { title: "NINJA Data — NINJA PROMAX" },
      { name: "description", content: "Ingestão, validação, normalização e qualidade dos dados da operação." },
      { property: "og:title", content: "NINJA Data — NINJA PROMAX" },
      { property: "og:description", content: "Ingestão, validação, normalização e qualidade dos dados da operação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DataPage,
});

function DataPage() {
  const project = useCurrentProject();
  const metrics = useLiveMetrics(project.data?.projectId);

  return <AppShell>
    <main className="ninja-system-init ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="NINJA DATA · SALA DE CONTROLE"
        title="Camada de Controle de Dados"
        description="Ingestão, validação, normalização, atribuição e qualidade visualizadas a partir dos registros observados do projeto atual."
      />
      <DenseDataControlRoom metrics={metrics.data} />
      <section className="mt-3 grid gap-3 md:grid-cols-3">
        {[
          ["Dados observados", metrics.data?.hasData ? "DISPONÍVEIS" : "AGUARDANDO FONTE", "Os contadores vêm do projeto atual."],
          ["Normalização", metrics.data ? "ATIVA" : "AGUARDANDO", "Métricas canônicas só são calculadas com registros disponíveis."],
          ["Banco externo", "NÃO INFERIDO", "A interface não apresenta provider externo como conectado sem evidência."],
        ].map(([title, state, detail]) => <article key={title} className="ninja-cyber-panel rounded-xl p-4"><p className="font-mono text-[8px] tracking-[.18em] text-slate-600">{title}</p><p className="mt-3 text-sm font-semibold text-white">{state}</p><p className="mt-2 text-[9px] leading-4 text-slate-600">{detail}</p></article>)}
      </section>
    </main>
  </AppShell>;
}
