import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { OwnerActionsCenter } from "../components/pendencias/OwnerActionsCenter";
import { parsePendingSearch, type PendingFilters } from "../services/owner-actions";

const TITLE = "Pendências e ações do dono — NINJA PROMAX";
const DESCRIPTION = "Tudo o que falta, quem resolve e o passo a passo — com o estado real de cada conexão.";

export const Route = createFileRoute("/pendencias")({
  validateSearch: (search: Record<string, unknown>): PendingFilters => parsePendingSearch(search),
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
  component: PendenciasPage,
});

function PendenciasPage() {
  const filters = Route.useSearch();
  return (
    <AppShell>
      <PageHeader eyebrow="CENTRAL DE PENDÊNCIAS" title="Pendências e ações do dono" description={DESCRIPTION} />
      <OwnerActionsCenter filters={filters} />
    </AppShell>
  );
}
