import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { MarketCompare } from "../components/market/MarketCompare";

export const Route = createFileRoute("/radar")({
  head: () => ({
    meta: [
      { title: "Market Radar — NINJA PROMAX" },
      { name: "description", content: "Sinais de mercado e oportunidades com fonte, data e nível de confiança." },
      { property: "og:title", content: "Market Radar — NINJA PROMAX" },
      { property: "og:description", content: "Sinais de mercado e oportunidades com fonte, data e nível de confiança." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <PageHeader
          eyebrow="GLOBAL MARKET RADAR"
          title="Opportunity Intelligence"
          description="As oportunidades de mercado sempre distinguem dado observado, estimativa NINJA e dado demo."
        />
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard
            actionLabel="Ativar camada"
            items={[
              { name: "Opportunity scoring", detail: "Contrato de score e base de explicabilidade.", status: "ready" },
              { name: "Sinais de mercado", detail: "Requer fontes de dados autorizadas.", status: "pending" },
              { name: "Visualização global", detail: "Estrutura pronta para sinais geográficos reais.", status: "pending" },
            ]}
          />
          <RunPanel
            title="Prontidão do radar"
            description="Verifica a prontidão local do módulo enquanto as fontes externas seguem não configuradas."
          />
        </div>
        <div className="mt-6">
          <MarketCompare />
        </div>
      </div>
    </AppShell>
  );
}
