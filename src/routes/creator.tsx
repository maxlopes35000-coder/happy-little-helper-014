import { createFileRoute } from "@tanstack/react-router";
import { Image, LayoutTemplate, WandSparkles, Video, Scissors, Music2, Captions, Sparkles, Upload, FolderOpen, Play } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/creator")({ component: CreatorStudioPage });

const tools = [
  { icon: Image, title: "Editor de Imagens", text: "Corte, redimensionamento e preparação de criativos." },
  { icon: Video, title: "Editor de Vídeos", text: "Fluxo para trim, formatos e renderização de mídia." },
  { icon: LayoutTemplate, title: "Page Builder", text: "Estruture páginas de venda por etapas do funil." },
  { icon: WandSparkles, title: "Templates Inteligentes", text: "Comece com uma estrutura alinhada ao objetivo comercial." },
  { icon: Scissors, title: "Timeline e Corte", text: "Base para clipes, trilhas e edição por duração." },
  { icon: Music2, title: "Áudio Licenciado", text: "Trilhas, efeitos e controles preparados para fontes autorizadas." },
  { icon: Captions, title: "Legendas", text: "Arquitetura para geração, edição e sincronização de legendas." },
  { icon: Sparkles, title: "AI Hook Lab", text: "Camada estratégica para testar ganchos e aberturas de criativos." },
];

function CreatorStudioPage() {
  return <div className="space-y-6">
    <PageHeader eyebrow="NINJA CREATOR STUDIO" title="Crie, teste e publique criativos" description="A base do estúdio para mídia e páginas de venda está pronta para receber os fluxos de edição e publicação." />
    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs tracking-[.2em] text-slate-400">MEDIA LIBRARY</p><h2 className="mt-2 text-lg font-semibold text-white">Importe seus materiais de criação</h2></div><button onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"><Upload size={16} /> Importar mídia</button></div>
      <input ref={inputRef} onChange={(event) => addMedia(event.target.files)} accept="image/*,video/*,audio/*" multiple className="hidden" type="file" />
      {media.length === 0 ? <button onClick={() => inputRef.current?.click()} className="mt-5 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/15 p-8 text-slate-400"><FolderOpen size={24} /><span className="mt-2 text-sm">Nenhuma mídia importada ainda. Clique para adicionar arquivos.</span></button> : <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{media.map((item) => <button type="button" onClick={() => item.type.startsWith("image/") && setSelected(item.url)} key={item.url} className="overflow-hidden rounded-xl border border-white/10 bg-black/20 p-3 text-left"><div className="flex aspect-video items-center justify-center rounded-lg bg-white/[.04]">{item.type.startsWith("image/") ? <img src={item.url} alt={item.name} className="h-full w-full object-cover" /> : item.type.startsWith("video/") ? <video src={item.url} className="h-full w-full object-cover" /> : <Music2 />}</div><p className="mt-2 truncate text-sm text-white">{item.name}</p><p className="text-xs text-slate-500">{item.type}</p></button>)}</div>}
    </section>
    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
      <p className="text-xs tracking-[.2em] text-slate-400">IMAGE EDITOR — MVP FUNCIONAL</p>
      {!selectedImage ? <p className="mt-3 text-sm text-slate-400">Selecione uma imagem da biblioteca clicando no card para começar a editar.</p> : <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_320px]"><div className={`relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-xl bg-black/30 p-4 ${aspect === "9:16 Reels" ? "aspect-[9/16] max-h-[520px]" : aspect === "1:1 Feed" ? "aspect-square" : aspect === "16:9 Landscape" ? "aspect-video" : ""}`}><img src={selectedImage.url} alt={selectedImage.name} className="max-h-[520px] max-w-full object-contain" style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`, transform: `rotate(${rotation}deg) scale(${scale / 100})` }} /><div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 text-center font-bold text-white drop-shadow-lg" style={{ fontSize: captionSize }}>{caption}</div></div><div className="space-y-5"><label className="block text-sm text-slate-300">Brilho <input className="mt-2 w-full" type="range" min="50" max="150" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} /></label><label className="block text-sm text-slate-300">Contraste <input className="mt-2 w-full" type="range" min="50" max="150" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} /></label><label className="block text-sm text-slate-300">Saturação <input className="mt-2 w-full" type="range" min="0" max="200" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} /></label><label className="block text-sm text-slate-300">Escala <input className="mt-2 w-full" type="range" min="50" max="150" value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label><label className="block text-sm text-slate-300">Formato <select className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white" value={aspect} onChange={(e) => setAspect(e.target.value)}><option>Original</option><option>1:1 Feed</option><option>9:16 Reels</option><option>16:9 Landscape</option></select></label><label className="block text-sm text-slate-300">Rotação <input className="mt-2 w-full" type="range" min="-180" max="180" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} /></label><label className="block text-sm text-slate-300">Texto <input className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Digite seu texto" /></label><label className="block text-sm text-slate-300">Tamanho do texto <input className="mt-2 w-full" type="range" min="16" max="72" value={captionSize} onChange={(e) => setCaptionSize(Number(e.target.value))} /></label><button onClick={() => { setBrightness(100); setContrast(100); setSaturation(100); setScale(100); setAspect("Original"); setRotation(0); setCaption(""); setCaptionSize(32); }} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white">Resetar ajustes</button></div></div>}
    </section>
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {tools.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <Icon className="h-6 w-6 text-slate-200" />
        <h2 className="mt-4 font-semibold text-white">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
      </article>)}
    </section>
    <section className="grid gap-4 lg:grid-cols-2"><article className="rounded-2xl border border-white/10 bg-white/[.03] p-6"><p className="text-xs tracking-[.2em] text-slate-400">ARQUITETURA DE PRODUÇÃO</p><p className="mt-3 text-sm leading-6 text-slate-300">Preview instantâneo no cliente, processamento pesado em infraestrutura de renderização, armazenamento de mídia e entrega por CDN. Recursos dependentes de FFmpeg, waveform, transcrição e segmentação serão conectados por etapas, sem fingir que já estão ativos.</p></article><article className="rounded-2xl border border-white/10 bg-white/[.03] p-6"><p className="text-xs tracking-[.2em] text-slate-400">FLUXO DE CRIATIVO</p><p className="mt-3 text-sm leading-6 text-slate-300">Importar → editar → gerar versões → analisar gancho → testar → publicar → medir → aprender. O objetivo é otimizar criativos para campanhas usando o histórico real da operação.</p></article></section>
    <section className="rounded-2xl border border-white/10 bg-black/20 p-6">
      <p className="text-xs tracking-[.2em] text-slate-400">PRINCÍPIO DO ESTÚDIO</p>
      <p className="mt-3 text-lg text-white">Criar → visualizar → testar → publicar. A plataforma deve trabalhar com versões reais dos criativos e páginas, sem fabricar métricas ou prova social.</p>
    </section>
    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6"><p className="text-xs tracking-[.2em] text-slate-400">ROADMAP DO EDITOR</p><ol className="mt-4 grid gap-3 text-sm text-slate-300 md:grid-cols-2"><li>01. Biblioteca e upload de mídia — em funcionamento no navegador</li><li>02. Editor de imagem por camadas</li><li>03. Timeline básica e trim</li><li>04. Texto, legendas e áudio</li><li>05. Formatos e exportação</li><li>06. AI Hook Lab e feedback pós-campanha</li></ol></section>
  </div>;
}
