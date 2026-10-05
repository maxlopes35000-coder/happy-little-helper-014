import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { CoreManager } from "../components/core/CoreManager";
import { DenseCoreArchitecture } from "../components/modules/DenseCoreArchitecture";
import { DenseSecurityGovernance } from "../components/modules/DenseSecurityGovernance";
import { NinjaShieldPanel } from "../components/modules/NinjaShieldPanel";
import { NinjaSecurityAuditPanel } from "../components/modules/NinjaSecurityAuditPanel";
import { PlatformStatusPanel } from "../components/modules/DenseStructureDepth";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { GlobalizationSettingsPanel } from "../components/modules/GlobalizationSettingsPanel";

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
  const project = useCurrentProject();

  return <AppShell>
    <main className="ninja-system-init ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <PageHeader eyebrow="NINJA CORE · SHIELD" title="Comando, organização e segurança" description="Base operacional compartilhada por todos os espaços, com contexto do projeto e controles de segurança visíveis." />
      <DenseCoreArchitecture project={project.data} />
      <DenseSecurityGovernance />\n      <NinjaShieldPanel />
      <NinjaSecurityAuditPanel />
      <GlobalizationSettingsPanel />
      <div className="mt-3"><PlatformStatusPanel {...(project.data?.organizationId ? { organizationId: project.data.organizationId } : {})} /></div>
      <div className="mt-3">
        <CoreManager />
      </div>
    </main>
  </AppShell>;
}
