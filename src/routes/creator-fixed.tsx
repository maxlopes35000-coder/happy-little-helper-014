import { createFileRoute } from "@tanstack/react-router";
import { Captions, Film, Image as ImageIcon, Layers, Music2, Sparkles, Upload, WandSparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PageHeader } from "../components/ui/PageHeader";

type MediaItem = { id: string; name: string; url: string; type: string };

type Clip = { id: string; name: string; start: number; end: number };

export const Route = createFileRoute("/creator-fixed")({ component: CreatorFixedPage });

function CreatorFixedPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [caption, setCaption] = useState("");
  const [format, setFormat] = useState("9:16 Reels");
  const [preset, setPreset] = useState("Cinematográfico");
  const [hook, setHook] = useState("Pare e veja isso antes de decidir.");
  const [clips, setClips] = useState<Clip[]>([]);
  const [playing, setPlaying] = useState(false);

  const selected = media.find((item) => item.id === selectedId);
  const imageFilter = useMemo(() => `brightness(${brightness}%) contrast(${contrast}%)`, [brightness, contrast]);

  function importMedia(files: FileList | null) {
    if (!files) return;
    const next = [...files].map((file) => ({ id: `${file.name}-${file.lastModified}`, name: file.name, url: URL.createObjectURL(file), type: file.type }));
    setMedia((current) => [...current, ...next]);
    if (!selectedId && next[0]) setSelectedId(next[0].id);
  }

  function addClip(item: MediaItem) {
    setClips((current) => current.some((clip) => clip.id === item.id) ? current : [...current, { id: item.id, name: item.name, start: 0, end: 15 }]);
  }

  return <div className="space-y-6">
    <PageHeader eyebrow="NINJA CREATOR STUDIO" title="Editor de anúncios — vídeo + imagem + campanha" description="Workspace visual para montar criativos, ajustar cortes, legendas e formatos de campanha. Render final e publicação dependem de serviços autorizados." />

    <section className="relative overflow-hidden rounded-3xl border border-red-500/20 bg-[#05060A] p-6 shadow-[0_0_90px_rgba(230,57,70,.08)]">
      <div className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_20%_20%,rgba(230,57,70,.16),transparent_30%),radial-gradient(circle_at_80%_30%,rgba(0,217,255,.12),transparent_28%),linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] [background-size:auto,auto,36px_36px,36px_36px]" />
      <div className="relative grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.24em] text-cyan-300">CREATIVE COMMAND DECK</p><h2 className="mt-2 text-xl font-semibold text-white">Preview cinematográfico</h2></div><button onClick={() => inputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black"><Upload size={16} /> Importar mídia</button></div>
          <input ref={inputRef} onChange={(e) => importMedia(e.target.files)} accept="image/*,video/*" multiple className="hidden" type="file" />
          <div className="mt-5 grid min-h-[420px] place-items-center overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-5 shadow-inner">
            {selected?.type.startsWith("video/") ? <video src={selected.url} controls className="max-h-[520px] max-w-full rounded-xl" /> : selected?.type.startsWith("image/") ? <img src={selected.url} alt={selected.name} className="max-h-[520px] max-w-full rounded-xl object-contain" style={{ filter: imageFilter }} /> : <div className="text-center text-slate-500"><Film size={34} className="mx-auto" /><p className="mt-3 text-sm">Importe uma imagem ou vídeo para começar.</p></div>}
            {selected ? <div className="pointer-events-none absolute inset-x-8 bottom-10 rounded-xl border border-white/10 bg-black/45 p-4 text-center text-lg font-semibold text-white shadow-[0_0_35px_rgba(0,217,255,.12)]">{caption || hook}</div> : null}
          </div>
        </div>
        <aside className="rounded-2xl border border-white/10 bg-white/[.035] p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-white"><WandSparkles size={17} className="text-cyan-300" /><span className="text-sm font-semibold">Direção do criativo</span></div>
          <label className="mt-5 block text-xs text-slate-400">Formato<select value={format} onChange={(e) => setFormat(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white"><option>9:16 Reels</option><option>4:5 Feed</option><option>1:1 Feed</option><option>16:9 Landscape</option></select></label>
          <label className="mt-4 block text-xs text-slate-400">Preset visual<select value={preset} onChange={(e) => setPreset(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white"><option>Cinematográfico</option><option>Natural</option><option>Vibrante</option><option>Alto contraste</option></select></label>
          <label className="mt-4 block text-xs text-slate-400">Brilho<input type="range" min="60" max="140" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="mt-3 w-full" /></label>
          <label className="mt-4 block text-xs text-slate-400">Contraste<input type="range" min="60" max="140" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="mt-3 w-full" /></label>
          <label className="mt-4 block text-xs text-slate-400">Texto/legenda<input value={caption} onChange={(e) => setCaption(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white" placeholder="Mensagem do anúncio" /></label>
        </aside>
      </div>
    </section>

    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Layers size={17} className="text-cyan-300" /><h3 className="font-semibold text-white">Biblioteca de mídia</h3></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{media.length ? media.map((item) => <button key={item.id} onClick={() => { setSelectedId(item.id); addClip(item); }} className={`rounded-xl border p-3 text-left ${item.id === selectedId ? "border-cyan-300/50 bg-cyan-300/5" : "border-white/10 bg-black/20"}`}>{item.type.startsWith("image/") ? <img src={item.url} alt={item.name} className="aspect-video w-full rounded-lg object-cover" /> : <video src={item.url} className="aspect-video w-full rounded-lg object-cover" />}<p className="mt-2 truncate text-xs text-white">{item.name}</p></button>) : <p className="text-sm text-slate-500">Nenhum arquivo importado.</p>}</div></div>
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Film size={17} className="text-red-300" /><h3 className="font-semibold text-white">Timeline de anúncio</h3></div><div className="mt-4 space-y-3">{clips.length ? clips.map((clip, index) => <div key={clip.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center justify-between gap-3"><span className="truncate text-sm text-white">{index + 1}. {clip.name}</span><span className="text-xs text-cyan-300">{clip.start}s → {clip.end}s</span></div><input type="range" min="0" max="60" value={clip.start} onChange={(e) => setClips((current) => current.map((x) => x.id === clip.id ? { ...x, start: Math.min(Number(e.target.value), x.end - 1) } : x))} className="mt-3 w-full" /></div>) : <p className="text-sm text-slate-500">Selecione mídia para criar a sequência.</p>}</div><button onClick={() => setPlaying((value) => !value)} className="mt-4 min-h-11 rounded-xl border border-white/10 px-4 py-2 text-sm text-white">{playing ? "Pausar prévia" : "Executar prévia"}</button></div>
    </section>

    <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Captions size={17} className="text-cyan-300" /><h3 className="font-semibold text-white">Legendas + Hook Lab</h3></div><textarea value={hook} onChange={(e) => setHook(e.target.value)} className="mt-4 min-h-28 w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white" /><div className="mt-3 flex flex-wrap gap-2">{["Atenção", "Curiosidade", "Dor", "Transformação"].map((goal) => <button key={goal} onClick={() => setHook(goal === "Atenção" ? "Pare e veja isso antes de decidir." : goal === "Curiosidade" ? "O detalhe que quase ninguém percebe..." : goal === "Dor" ? "Ainda sofre com esse problema todos os dias?" : "Veja a transformação em poucos passos.")} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-300 hover:border-cyan-300/30">{goal}</button>)}</div></div>
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Sparkles size={17} className="text-red-300" /><h3 className="font-semibold text-white">Handoff para campanha</h3></div><p className="mt-4 text-sm leading-6 text-slate-400">Formato <strong className="text-white">{format}</strong>, preset <strong className="text-white">{preset}</strong> e {clips.length} clipe(s) preparados. A publicação em Meta deve ocorrer por integração oficial autorizada.</p><button onClick={() => localStorage.setItem("ninja.creator.campaignDraft", JSON.stringify({ format, preset, hook, clips }))} className="mt-4 min-h-11 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black">Salvar rascunho de campanha</button></div>
    </section>

    <section className="rounded-2xl border border-red-400/15 bg-red-400/[.03] p-5"><div className="flex items-center gap-2 text-red-200"><ImageIcon size={17} /><span className="text-xs tracking-[.2em]">RENDER / PUBLICAÇÃO</span></div><p className="mt-2 text-sm text-slate-400">O editor e a timeline são funcionais no navegador. O render FFmpeg/server-side e a publicação automática em Meta ficam atrás das integrações de produção, para não fingir que um arquivo foi renderizado ou publicado quando ainda não foi.</p></section>
  </div>;
}
