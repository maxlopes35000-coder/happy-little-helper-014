import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { CoreManager } from "../components/core/CoreManager";
import { ModuleVisual } from "../components/modules/ModuleVisual";
import { PageHeader } from "../components/ui/PageHeader";
import architectureAsset from "@/assets/ninja-architecture.jpg.asset.json";
import shieldAsset from "@/assets/ninja-shield.jpg.asset.json";

export const Route = createFileRoute("/core")({
  head: () => ({
    meta: [
      { title: "NINJA Core e Shield — NINJA PROMAX" },
      { name: "description", content: "Organizações, projetos, papéis, segurança e limites de acesso do NINJA PROMAX." },
      { property: "og:title", content: "NINJA Core e Shield — NINJA PROMAX" },
      { property: "og:description", content: "Organizações, projetos, papéis, segurança e limites de acesso do NINJA PROMAX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CorePage,
});

function CorePage() {
  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <PageHeader eyebrow="NINJA CORE" title="Comando, organização e segurança" description="Base para organizações, áreas de trabalho, projetos e limites de papéis em toda a plataforma." />
        <div className="grid gap-6 xl:grid-cols-2">
          <ModuleVisual src={architectureAsset.url} alt="Arquitetura integrada do NINJA PROMAX entre tráfego, dados, inteligência e segurança" eyebrow="ARQUITETURA NINJA PROMAX" title="Uma base única para todos os módulos" description="A visão integrada acompanha a arquitetura modular definida no PDF." loading="eager" />
          <ModuleVisual src={shieldAsset.url} alt="NINJA Shield protegendo usuários, APIs, webhooks, dados e integrações" eyebrow="NINJA SHIELD" title="Segurança em todas as camadas" description="Autenticação, autorização, validação e monitoramento cercam os pontos críticos da operação." loading="eager" />
        </div>
        <CoreManager />
      </main>
    </AppShell>
  );
}