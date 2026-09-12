import { createFileRoute } from "@tanstack/react-router";
import { Image, LayoutTemplate, WandSparkles, Video } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/creator")({ component: CreatorStudioPage });

const tools = [
  { icon: Image, title: "Editor de Imagens", text: "Corte, redimensionamento e preparação de criativos." },
  { icon: Video, title: "Editor de Vídeos", text: "Fluxo para trim, formatos e renderização de mídia." },
  { icon: LayoutTemplate, title: "Page Builder", text: "Estruture páginas de venda por etapas do funil." },
  { icon: WandSparkles, title: "Templates Inteligentes", text: "Comece com uma estrutura alinhada ao objetivo comercial." },
];

function CreatorStudioPage() {
  return <div className="space-y-6">
    <PageHeader eyebrow="NINJA CREATOR STUDIO" title="Crie, teste e publique criativos" description="A base do estúdio para mídia e páginas de venda está pronta para receber os fluxos de edição e publicação." />
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {tools.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <Icon className="h-6 w-6 text-slate-200" />
        <h2 className="mt-4 font-semibold text-white">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
      </article>)}
    </section>
    <section className="rounded-2xl border border-white/10 bg-black/20 p-6">
      <p className="text-xs tracking-[.2em] text-slate-400">PRINCÍPIO DO ESTÚDIO</p>
      <p className="mt-3 text-lg text-white">Criar → visualizar → testar → publicar. A plataforma deve trabalhar com versões reais dos criativos e páginas, sem fabricar métricas ou prova social.</p>
    </section>
  </div>;
}
