import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Captions, Film, Layers, Sparkles, Upload, WandSparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { createCreatorDraftJob } from "../services/ninja-creator-engine";
import { listCreatorProjects, saveCreatorDraft } from "../services/ninja-creator-persistence";
import { buildAttentionChecks, normalizeCutInterval } from "../services/attention-triggers";
import { parseModelingBrief, type ModelingBrief } from "../services/ad-library-reference";

type MediaItem = { id: string; name: string; url: string; type: string };
type Clip = { id: string; name: string; start: number; end: number };

export const Route = createFileRoute("/creator")({
  validateSearch: (search: Record<string, unknown>): { brief?: ModelingBrief } => {
    const brief = parseModelingBrief(search.brief);
    return brief ? { brief } : {};
  },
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
  const inputRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [caption, setCaption] = useState("");
  const [format, setFormat] = useState(() => (brief?.formatoCriativo.includes("9:16") ? "9:16 Reels" : brief?.formatoCriativo.includes("16:9") ? "16:9 Landscape" : "9:16 Reels"));
  const [preset, setPreset] = useState("Cinematográfico");
  const [hook, setHook] = useState("");
  const [clips, setClips] = useState<Clip[]>([]);
  const [projectId, setProjectId] = useState<string>();
  const [creatorProjectId, setCreatorProjectId] = useState<string>();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "unavailable" | "error">("idle");
  const [cutInterval, setCutInterval] = useState(3);
  const [hasCaptionTrack, setHasCaptionTrack] = useState(false);
  const [hasCtaText, setHasCtaText] = useState(false);
  const [ctaNearEnd, setCtaNearEnd] = useState(false);
  const [dismissedChecks, setDismissedChecks] = useState<string[]>([]);

  const selected = media.find((item) => item.id === selectedId);
  const imageFilter = useMemo(() => `brightness(${brightness}%) contrast(${contrast}%)`, [brightness, contrast]);
  const attentionChecks = useMemo(() => buildAttentionChecks({ mediaCount: media.length, hookText: hook, captionText: caption, hasCaptionTrack, hasCtaText, ctaNearEnd, ctaText: caption, cutIntervalSeconds: cutInterval, clipCount: clips.length, firstClipDurationSeconds: clips[0] ? clips[0].end - clips[0].start : undefined }), [media.length, hook, caption, hasCaptionTrack, hasCtaText, cutInterval, clips]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const { data, error } = await supabase.from("projects").select("id").limit(1).maybeSingle();
      if (!active) return;
      if (error || !data?.id) {
        setSaveState("unavailable");
        return;
      }
      setProjectId(data.id);
      try {
        const projects = await listCreatorProjects(data.id);
        const latest = projects[0];
        if (latest && active) {
          setCreatorProjectId(latest.id);
          setFormat(latest.format);
          setPreset(latest.preset);
          setHook(latest.hook);
        }
      } catch {
        if (active) setSaveState("error");
      }
    }
    void hydrate();
    return () => { active = false; };
  }, []);

  function importMedia(files: FileList | null) {
    if (!files) return;
    const next = [...files].map((file) => ({ id: `${file.name}-${file.lastModified}`, name: file.name, url: URL.createObjectURL(file), type: file.type }));
    setMedia((current) => [...current, ...next]);
    if (!selectedId && next[0]) setSelectedId(next[0].id);
  }

  function addClip(item: MediaItem) {
    setClips((current) => current.some((clip) => clip.id === item.id) ? current : [...current, { id: item.id, name: item.name, start: 0, end: 15 }]);
  }

  async function persistDraft() {
    if (!projectId) {
      setSaveState("unavailable");
      return;
    }
    setSaveState("saving");
    try {
      const draft = createCreatorDraftJob({
        id: crypto.randomUUID(),
        now: new Date().toISOString(),
        draft: { format, preset, hook, caption, clips: clips.map((clip) => ({ mediaId: clip.id, startSeconds: clip.start, endSeconds: clip.end })) },
      }).draft;
      const payload = creatorProjectId ? { projectId, creatorProjectId, name: "Criativo sem título", draft } : { projectId, name: "Criativo sem título", draft };
      const saved = await saveCreatorDraft(payload);
      setCreatorProjectId(saved.id);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><div className="space-y-6">
    <PageHeader eyebrow="NINJA CREATOR STUDIO" title="Editor de anúncios — vídeo + imagem + campanha" description="Workspace visual para montar criativos, ajustar cortes, legendas e formatos de campanha. Render final e publicação dependem de serviços autorizados." />
    {brief ? <ModelingBriefBanner brief={brief} /> : null}
    <section className="relative overflow-hidden rounded-3xl border border-red-500/20 bg-[#05060A] p-6 shadow-[0_0_90px_rgba(230,57,70,.08)]">
      <div className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_20%_20%,rgba(230,57,70,.16),transparent_30%),radial-gradient(circle_at_80%_30%,rgba(255,0,51,.08),transparent_28%),linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] [background-size:auto,auto,36px_36px,36px_36px]" />
      <div className="relative grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.24em] text-red-300">CREATIVE COMMAND DECK</p><h2 className="mt-2 text-xl font-semibold text-white">Preview cinematográfico</h2></div><button onClick={() => inputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black"><Upload size={16} /> Importar mídia</button></div>
          <input ref={inputRef} onChange={(e) => importMedia(e.target.files)} accept="image/*,video/*" multiple className="hidden" type="file" />
          <div className="mt-5 grid min-h-[420px] place-items-center overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-5 shadow-inner">
            {selected?.type.startsWith("video/") ? <video src={selected.url} controls className="max-h-[520px] max-w-full rounded-xl" /> : selected?.type.startsWith("image/") ? <img src={selected.url} alt={selected.name} className="max-h-[520px] max-w-full rounded-xl object-contain" style={{ filter: imageFilter }} /> : <div className="text-center text-slate-500"><Film size={34} className="mx-auto" /><p className="mt-3 text-sm">Importe uma imagem ou vídeo para começar.</p></div>}
            {selected ? <div className="pointer-events-none absolute inset-x-8 bottom-10 rounded-xl border border-white/10 bg-black/45 p-4 text-center text-lg font-semibold text-white shadow-[0_0_35px_rgba(255,0,51,.08)]">{caption || hook}</div> : null}
          </div>
        </div>
        <aside className="rounded-2xl border border-white/10 bg-white/[.035] p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-white"><WandSparkles size={17} className="text-red-300" /><span className="text-sm font-semibold">Direção do criativo</span></div>
          <label className="mt-5 block text-xs text-slate-400">Formato<select value={format} onChange={(e) => setFormat(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white"><option>9:16 Reels</option><option>4:5 Feed</option><option>1:1 Feed</option><option>16:9 Landscape</option></select></label>
          <label className="mt-4 block text-xs text-slate-400">Preset visual<select value={preset} onChange={(e) => setPreset(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white"><option>Cinematográfico</option><option>Natural</option><option>Vibrante</option><option>Alto contraste</option></select></label>
          <label className="mt-4 block text-xs text-slate-400">Brilho<input type="range" min="60" max="140" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="mt-3 w-full" /></label>
          <label className="mt-4 block text-xs text-slate-400">Contraste<input type="range" min="60" max="140" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="mt-3 w-full" /></label>
          <label className="mt-4 block text-xs text-slate-400">Texto/legenda<input value={caption} onChange={(e) => setCaption(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white" placeholder="Mensagem do anúncio" /></label>
        </aside>
      </div>
    </section>
    <section className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.2em] text-red-200">PAINEL ASSISTIDO</p><h3 className="mt-1 font-semibold text-white">Gatilhos de atenção</h3></div><label className="text-xs text-slate-400">Ritmo didático<input type="number" min="1" max="10" value={cutInterval} onChange={(e) => setCutInterval(normalizeCutInterval(e.target.value))} className="ml-2 h-9 w-16 rounded-lg border border-white/10 bg-black/30 px-2 text-center text-white" /> s</label></div>
        <p className="mt-3 text-xs leading-5 text-slate-500">Sugestões baseadas em boas práticas conhecidas. O padrão de 3s é didático, não uma regra de performance e não garante retenção ou visualizações.</p>
        <div className="mt-4 space-y-3">{attentionChecks.filter((check) => !dismissedChecks.includes(check.id)).map((check) => <div key={check.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-start gap-3"><CheckCircle2 size={18} className={check.status === "ok" ? "mt-0.5 text-emerald-300" : "mt-0.5 text-amber-300"} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium text-white">{check.title}</span><span className="text-[10px] uppercase tracking-wider text-slate-500">{check.status === "ok" ? "VERIFICADO" : check.status === "waiting" ? "AGUARDANDO" : "SUGESTÃO"}</span></div><p className="mt-1 text-xs leading-5 text-slate-400">{check.message}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => { if (check.id === "captions") setHasCaptionTrack(true); if (check.id === "cta") { setHasCtaText(true); setCtaNearEnd(true); setCaption((current) => current || "Saiba mais"); } if (check.id === "hook") setHook((current) => current || "Pare e veja isso antes de decidir."); if (check.id === "cut-rhythm" && clips.length === 0 && media[0]) addClip(media[0]); }} className="min-h-9 rounded-lg bg-white px-3 text-xs font-semibold text-black">{check.actionLabel}</button>{check.status !== "ok" ? <button onClick={() => setDismissedChecks((current) => [...current, check.id])} className="min-h-9 rounded-lg border border-white/10 px-3 text-xs text-slate-400">Dispensar</button> : null}</div></div></div></div>)}</div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Captions size={17} className="text-red-300" /><h3 className="font-semibold text-white">Controles rápidos</h3></div><label className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300"><span>Legenda preparada</span><input type="checkbox" checked={hasCaptionTrack} onChange={(e) => setHasCaptionTrack(e.target.checked)} /></label><label className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300"><span>CTA configurado</span><input type="checkbox" checked={hasCtaText} onChange={(e) => setHasCtaText(e.target.checked)} /></label><label className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300"><span>CTA próximo do fim</span><input type="checkbox" checked={ctaNearEnd} onChange={(e) => setCtaNearEnd(e.target.checked)} /></label><div className="mt-4 rounded-xl border border-amber-300/10 bg-amber-300/[.03] p-3 text-xs leading-5 text-amber-200">Nenhuma sugestão altera ou publica o criativo automaticamente. Você decide aplicar, revisar ou dispensar.</div></div>
    </section>
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Layers size={17} className="text-red-300" /><h3 className="font-semibold text-white">Biblioteca de mídia</h3></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{media.length ? media.map((item) => <button key={item.id} onClick={() => { setSelectedId(item.id); addClip(item); }} className={`rounded-xl border p-3 text-left ${item.id === selectedId ? "border-red-300/50 bg-red-300/5" : "border-white/10 bg-black/20"}`}>{item.type.startsWith("image/") ? <img src={item.url} alt={item.name} className="aspect-video w-full rounded-lg object-cover" /> : <video src={item.url} className="aspect-video w-full rounded-lg object-cover" />}<p className="mt-2 truncate text-xs text-white">{item.name}</p></button>) : <p className="text-sm text-slate-500">Nenhum arquivo importado.</p>}</div></div>
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Film size={17} className="text-red-300" /><h3 className="font-semibold text-white">Timeline de anúncio</h3></div><div className="mt-4 space-y-3">{clips.length ? clips.map((clip, index) => <div key={clip.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center justify-between gap-3"><span className="truncate text-sm text-white">{index + 1}. {clip.name}</span><span className="text-xs text-red-300">{clip.start}s → {clip.end}s</span></div><input type="range" min="0" max="60" value={clip.start} onChange={(e) => setClips((current) => current.map((x) => x.id === clip.id ? { ...x, start: Math.min(Number(e.target.value), x.end - 1) } : x))} className="mt-3 w-full" /></div>) : <p className="text-sm text-slate-500">Selecione mídia para criar a sequência.</p>}</div></div>
    </section>
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Captions size={17} className="text-red-300" /><h3 className="font-semibold text-white">Legendas + Hook Lab</h3></div><textarea value={hook} onChange={(e) => setHook(e.target.value)} className="mt-4 min-h-28 w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white" /><div className="mt-3 flex flex-wrap gap-2">{["Atenção", "Curiosidade", "Dor", "Transformação"].map((goal) => <button key={goal} onClick={() => setHook(goal === "Atenção" ? "Pare e veja isso antes de decidir." : goal === "Curiosidade" ? "O detalhe que quase ninguém percebe..." : goal === "Dor" ? "Ainda sofre com esse problema todos os dias?" : "Veja a transformação em poucos passos.")} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-300 hover:border-red-300/30">{goal}</button>)}</div></div>
      <div className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5"><div className="flex items-center gap-2"><Sparkles size={17} className="text-red-300" /><h3 className="font-semibold text-white">Handoff para campanha</h3></div><p className="mt-4 text-sm leading-6 text-slate-400">Formato <strong className="text-white">{format}</strong>, preset <strong className="text-white">{preset}</strong> e {clips.length} clipe(s) preparados. O rascunho é persistido no projeto autenticado quando disponível.</p><button onClick={() => void persistDraft()} disabled={saveState === "saving"} className="mt-4 min-h-11 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50">{saveState === "saving" ? "Salvando…" : saveState === "saved" ? "Rascunho salvo" : "Salvar rascunho"}</button>{saveState === "unavailable" ? <p className="mt-2 text-xs text-amber-300">Projeto real não disponível nesta sessão.</p> : saveState === "error" ? <p className="mt-2 text-xs text-red-300">Não foi possível persistir o rascunho.</p> : null}</div>
    </section>
    <section className="rounded-2xl border border-red-400/15 bg-red-400/[.03] p-5"><p className="text-xs tracking-[.2em] text-red-200">RENDER / PUBLICAÇÃO</p><p className="mt-2 text-sm text-slate-400">O editor e a timeline funcionam no navegador. O render FFmpeg/server-side e a publicação automática em Meta ficam atrás das integrações de produção, para não fingir que um arquivo foi renderizado ou publicado quando ainda não foi.</p></section>
  </div></main></AppShell>;
}
