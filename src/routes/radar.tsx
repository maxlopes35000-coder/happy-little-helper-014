import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { MarketCompare } from "../components/market/MarketCompare";
import { ModuleVisual } from "../components/modules/ModuleVisual";
import radarAsset from "@/assets/ninja-market-radar.jpg.asset.json";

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
        <ModuleVisual
          src={radarAsset.url}
          alt="NINJA Market Radar com globo, sinais de demanda, concorrência e oportunidades por mercado"
          eyebrow="VISÃO DO MÓDULO"
          title="Inteligência de oportunidades por mercado"
          description="O globo e os painéis representam a visão planejada. Sinais reais só aparecem após conexão de fontes autorizadas."
          loading="eager"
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
