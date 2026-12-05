import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { DeveloperEcosystemHub } from "../components/dev-ecosystem/DeveloperEcosystemHub";
import { GraphifyConnectionPanel } from "../components/dev-ecosystem/GraphifyConnectionPanel";
import { SpecialistsPanel } from "../components/dev-ecosystem/SpecialistsPanel";

const TITLE = "Developer Ecosystem — NINJA PROMAX";
const DESCRIPTION = "Centro de engenharia: agentes de programação, repositórios, MCP, integrações, testes e aprendizado, com o estado real de cada parte.";

export const Route = createFileRoute("/dev-ecosistema")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DevEcosystemPage,
});

function DevEcosystemPage() {
  return (
    <AppShell>
      <PageHeader eyebrow="NINJA DEVELOPER ECOSYSTEM" title="Centro de engenharia" description={DESCRIPTION} />
      <div className="grid gap-5">
        <GraphifyConnectionPanel />
        <SpecialistsPanel />
        <DeveloperEcosystemHub />
      </div>
    </AppShell>
  );
}
