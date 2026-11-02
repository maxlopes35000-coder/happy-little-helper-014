import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { VideoEditor } from "../components/creator/VideoEditor";
import { useCurrentProject } from "../lib/ninja-data";
import { parseModelingBrief, type ModelingBrief } from "../services/ad-library-reference";

export const Route = createFileRoute("/creator")({
  validateSearch: (search: Record<string, unknown>): { brief?: ModelingBrief } => {
    const brief = parseModelingBrief(search.brief);
    return brief ? { brief } : {};
  },
  head: () => ({
    meta: [
      { title: "Editor de vídeo — NINJA Creator Studio" },
      { name: "description", content: "Editor de vídeo com linha do tempo, cortes, textos, legendas automáticas, narração com voz e exportação para Reels, feed e YouTube." },
      { property: "og:title", content: "Editor de vídeo — NINJA Creator Studio" },
      { property: "og:description", content: "Monte criativos em vídeo com legendas automáticas, narração e exportação nos formatos 9:16, 1:1, 4:5 e 16:9." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreatorStudioPage,
});

function ModelingBriefBanner({ brief }: { brief: ModelingBrief }) {
  return <section aria-label="Brief de modelagem" className="rounded-2xl border border-primary/30 bg-card p-5">
    <p className="text-xs tracking-[.2em] text-primary">BRIEF DE MODELAGEM · ESTIMATIVA NINJA</p>
    <p className="mt-1 text-sm text-muted-foreground">Referência: {brief.referencia}</p>
    <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <div><dt className="text-xs text-muted-foreground">Gatilhos</dt><dd>{brief.gatilhos.join(", ") || "—"}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Formato</dt><dd>{brief.formatoCriativo || "—"}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Oferta</dt><dd>{brief.estruturaOferta || "—"}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Entrega</dt><dd>{brief.entrega || "—"}</dd></div>
    </dl>
    <p className="mt-3 text-xs text-muted-foreground">Use só a estrutura como guia e crie um criativo ORIGINAL com suas próprias mídias e textos.</p>
  </section>;
}

function CreatorStudioPage() {
  const { brief } = Route.useSearch();
  const { data: project } = useCurrentProject();
  return (
    <AppShell>
      <main className="mx-auto max-w-[1700px] space-y-5 p-4 sm:p-6">
        <PageHeader eyebrow="NINJA CREATOR STUDIO" title="Editor de vídeo" description="Corte, junte, escreva textos, gere legendas e narração e exporte para Reels, feed ou YouTube." />
        {brief ? <ModelingBriefBanner brief={brief} /> : null}
        {project?.projectId ? <VideoEditor key={project.projectId} projectId={project.projectId} /> : <p className="text-sm text-slate-400">Entre na sua conta e escolha um projeto para editar.</p>}
      </main>
    </AppShell>
  );
}
