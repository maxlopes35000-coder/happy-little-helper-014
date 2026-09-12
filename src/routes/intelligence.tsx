import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { ModuleVisual } from "../components/modules/ModuleVisual";
import { PageHeader } from "../components/ui/PageHeader";
import aiCoreAsset from "@/assets/ninja-ai-core.jpg.asset.json";

export const Route = createFileRoute("/intelligence")({
  head: () => ({
    meta: [
      { title: "NINJA Intelligence — NINJA PROMAX" },
      { name: "description", content: "Diagnósticos e recomendações baseados nos dados identificados da operação." },
      { property: "og:title", content: "NINJA Intelligence — NINJA PROMAX" },
      { property: "og:description", content: "Diagnósticos e recomendações baseados nos dados identificados da operação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntelligencePage,
});

function IntelligencePage() {
  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <PageHeader eyebrow="NINJA INTELLIGENCE" title="Inteligência e IA" description="Diagnósticos, recomendações e propostas de ação precisam partir de dados identificados e sinais de confiança." />
        <ModuleVisual src={aiCoreAsset.url} alt="NINJA AI Core analisando métricas e apresentando diagnósticos e recomendações" eyebrow="NINJA AI STRATEGIST" title="Inteligência orientada ao resultado real" description="A visão do PDF une diagnóstico, previsão e recomendação. A IA não fabrica métricas, provas sociais ou promessas de resultado." loading="eager" />
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard actionLabel="Preparar motor" items={[{name:"Contratos de insight",detail:"Estrutura achados observados e suas evidências.",status:"ready"},{name:"Camada de recomendação",detail:"Prepara propostas de ação com limites de confirmação.",status:"ready"},{name:"Adapter de IA",detail:"Nenhum provedor está configurado.",status:"blocked"}]} />
          <RunPanel title="Prontidão da inteligência" description="Executa uma verificação local da arquitetura; não gera recomendações de negócio inventadas." />
        </div>
      </main>
    </AppShell>
  );
}