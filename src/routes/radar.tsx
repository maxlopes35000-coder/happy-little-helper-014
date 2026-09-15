import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { MarketCompare } from "../components/market/MarketCompare";
import { MarketGlobe } from "../components/modules/MarketGlobe";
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
      <div className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-6 sm:p-8">
        <div className="mb-3 flex items-center justify-between gap-3"><span className="ninja-live">GLOBAL SIGNALS</span><span className="font-mono text-[10px] tracking-[.18em] text-cyan-300/60">RADAR NODE // ONLINE</span></div>
        <PageHeader
          eyebrow="GLOBAL MARKET RADAR"
          title="Opportunity Intelligence"
          description="As oportunidades de mercado sempre distinguem dado observado, estimativa NINJA e dado demo."
        />
        <MarketGlobe />
        <ModuleVisual
          src={radarAsset.url}
          alt="NINJA Market Radar com globo, sinais de demanda, concorrência e oportunidades por mercado"
          eyebrow="VISÃO DO MÓDULO"
          title="Inteligência de oportunidades por mercado"
          description="O radar mostra a camada interativa; sinais reais só aparecem após conexão de fontes autorizadas."
          loading="eager"
        />
        <section className="ninja-panel ninja-action mb-6 rounded-2xl p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-mono text-xs tracking-[.18em] text-cyan-300">GLOBAL OPERATION GRID</p><h2 className="mt-2 text-xl font-semibold text-white">Mercados conectados ao radar</h2></div><div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg border border-cyan-300/15 bg-cyan-300/[.03] px-4 py-3"><strong className="block text-lg text-cyan-200">LIVE</strong>FONTES</div><div className="rounded-lg border border-cyan-300/15 bg-cyan-300/[.03] px-4 py-3"><strong className="block text-lg text-cyan-200">SCAN</strong>SINAIS</div><div className="rounded-lg border border-red-300/15 bg-red-400/[.03] px-4 py-3"><strong className="block text-lg text-red-200">WAIT</strong>APROVAÇÃO</div></div></div></section>
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard
            actionLabel="Ativar camada"
            items={[
              { name: "Opportunity scoring", detail: "Contrato de score e base de explicabilidade.", status: "ready" },
              { name: "Sinais de mercado", detail: "Requer fontes de dados autorizadas.", status: "pending" },
              { name: "Visualização global", detail: "Camada interativa pronta; geometria geográfica real segue pendente.", status: "pending" },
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
