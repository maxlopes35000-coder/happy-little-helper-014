import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { contentHead } from "@/lib/content-head";
import { OrganicEngine } from "@/features/organic/OrganicEngine";

export const Route = createFileRoute("/organico")({
  head: () =>
    contentHead(
      "Motor orgânico",
      "Transforme uma oferta em páginas de busca, conteúdo curto e calendário de publicação para gerar tráfego sem mídia paga.",
    ),
  component: OrganicPage,
});

function OrganicPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <PageHeader
          eyebrow="Orgânico"
          title="Motor de tráfego sem mídia paga"
          description="Uma oferta vira páginas de busca, até 40 peças de conteúdo e um calendário de 21 dias. O tráfego vem de Google, vídeo curto e indicação — sem gastar em anúncio."
        />
        <OrganicEngine />
      </div>
    </AppShell>
  );
}
