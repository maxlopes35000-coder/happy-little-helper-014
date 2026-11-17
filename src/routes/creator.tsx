import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { Film, Image as ImageIcon } from "lucide-react";
import { VideoEditor } from "../components/creator/VideoEditor";
import { ImageEditor } from "../components/creator/ImageEditor";
import { MediaVault } from "../components/creator/MediaVault";
import { CreatorProjects } from "../components/creator/CreatorProjects";
import { useCurrentProject } from "../lib/ninja-data";
import { parseModelingBrief, type ModelingBrief } from "../services/ad-library-reference";

type Aba = "biblioteca" | "projetos";
type Search = { brief?: ModelingBrief; aba?: Aba; modo?: "video" | "imagem"; projeto?: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/creator")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    const brief = parseModelingBrief(search.brief);
    if (brief) out.brief = brief;
    if (search.aba === "biblioteca" || search.aba === "projetos") out.aba = search.aba;
    if (search.modo === "video" || search.modo === "imagem") out.modo = search.modo;
    if (typeof search.projeto === "string" && UUID.test(search.projeto)) out.projeto = search.projeto;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Editor de vídeo e imagem — NINJA Creator Studio" },
      { name: "description", content: "Editor de vídeo e imagem com legendas automáticas, narração, IA, cofre de mídia por produto e projetos com versões." },
      { property: "og:title", content: "NINJA Creator Studio — editor, cofre de mídia e projetos" },
      { property: "og:description", content: "Monte criativos em vídeo e imagem, guarde suas mídias com direito de uso e organize projetos com versões." },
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

const HEADERS: Record<Aba | "video" | "imagem", { title: string; description: string }> = {
  video: { title: "Editor de vídeo", description: "Corte, junte, escreva textos, gere legendas, narração, imagens e cenas com IA e exporte para Reels, feed ou YouTube." },
  imagem: { title: "Editor de imagem", description: "Monte criativos com camadas, textos e formas; crie imagens, tire o fundo e melhore fotos com IA." },
  biblioteca: { title: "Cofre de mídia", description: "Suas fotos, vídeos e músicas num só lugar, ligados ao produto e com o direito de uso anotado." },
  projetos: { title: "Projetos", description: "Todos os seus vídeos e imagens do editor. Abra, renomeie, salve uma versão ou apague." },
};

function CreatorStudioPage() {
  const { brief, aba, modo, projeto } = Route.useSearch();
  const navigate = useNavigate({ from: "/creator" });
  const { data: project } = useCurrentProject();
  const mode = modo ?? "video";
  const header = HEADERS[aba ?? mode];
  const setMode = (m: "video" | "imagem") => void navigate({ search: (s: Search) => ({ ...(s.brief ? { brief: s.brief } : {}), modo: m }) });

  return (
    <AppShell>
      <main className="ninja-editor-workspace mx-auto max-w-[1700px] space-y-5 p-4 sm:p-6">
        <PageHeader eyebrow="NINJA CREATOR STUDIO" title={header.title} description={header.description} />
        {!aba ? (
          <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1" role="tablist" aria-label="Tipo de editor">
            <button type="button" role="tab" aria-selected={mode === "video"} onClick={() => setMode("video")} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm ${mode === "video" ? "bg-red-500/20 text-red-100" : "text-slate-400"}`}><Film size={15} />Vídeo</button>
            <button type="button" role="tab" aria-selected={mode === "imagem"} onClick={() => setMode("imagem")} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm ${mode === "imagem" ? "bg-red-500/20 text-red-100" : "text-slate-400"}`}><ImageIcon size={15} />Imagem</button>
          </div>
        ) : null}
        {brief && !aba ? <ModelingBriefBanner brief={brief} /> : null}
        {!project?.projectId ? <p className="text-sm text-slate-400">Entre na sua conta e escolha um projeto para editar.</p>
          : aba === "biblioteca" ? <MediaVault key={project.projectId} projectId={project.projectId} />
          : aba === "projetos" ? <CreatorProjects key={project.projectId} projectId={project.projectId} />
          : mode === "video" ? <VideoEditor key={`${project.projectId}:${projeto ?? ""}`} projectId={project.projectId} initialProjectId={projeto} />
          : <ImageEditor key={`${project.projectId}:${projeto ?? ""}`} projectId={project.projectId} initialProjectId={projeto} />}
      </main>
    </AppShell>
  );
}
