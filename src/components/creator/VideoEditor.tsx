import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Captions, CheckCircle2, Download, FilePlus2, Film, Loader2, Mic, Music, Pause, Play, Plus, Redo2, Scissors, SkipBack, Sparkles, Type, Undo2, Upload, X, ZoomIn } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { VideoEngine } from "@/lib/video-engine";
import { CAPTION_RATE, decodeMono16k, encodeWav, mediaDuration, rmsEnvelope } from "@/lib/video-audio";
import { buildAttentionChecks } from "@/services/attention-triggers";
import {
  addAudio, addText, ASPECTS, captionsFromSegments, duplicateClip, EMPTY_TIMELINE, formatTime, isAspect, locate, newClip, parseTimeline, removeItem, replaceCaptions,
  speechWindows, splitAt, totalDuration, clipStarts, type Aspect, type EditorAsset, type MediaKind, type Timeline,
} from "@/services/video-timeline";
import { EditorTimeline } from "./EditorTimeline";
import { EditorInspector } from "./EditorInspector";
import { createScene, dataUrlToBlob, generateImage, pollScene, saveImageAsset, waitScene, type SceneJob } from "@/lib/creator-ai-client";

const BUCKET = "creator-media";
const VOICES = [
  { id: "Kore", label: "Kore — firme" },
  { id: "Puck", label: "Puck — animada" },
  { id: "Charon", label: "Charon — grave" },
  { id: "Aoede", label: "Aoede — leve" },
];
const LANGS = [{ id: "pt", label: "Português" }, { id: "es", label: "Espanhol" }, { id: "en", label: "Inglês" }];
const uid = () => crypto.randomUUID();

type ProjectRow = { id: string; name: string; aspect: string; timeline: Json; updated_at: string };
type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";
type Job = { kind: "captions" | "narration" | "export" | "upload" | "image" | "scene"; label: string; progress: number; abort?: AbortController };
type SceneRow = { id: string; status: SceneJob["status"]; progress: number; prompt: string; asset_id: string | null; error_message: string | null; created_at: string };
const SCENE_STATUS: Record<SceneJob["status"], string> = { queued: "Na fila", in_progress: "Sendo feita", completed: "Pronta", failed: "Falhou" };

async function authHeader(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

function kindOf(mime: string): MediaKind | null {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return null;
}

export function VideoEditor({ projectId, initialProjectId }: { projectId: string; initialProjectId?: string | undefined }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<VideoEngine | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const blobs = useRef(new Map<string, Blob>());
  const urls = useRef(new Map<string, string>());
  const decoded = useRef(new Map<string, Float32Array | null>());

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [name, setName] = useState("Vídeo sem título");
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [timeline, setTimeline] = useState<Timeline>(EMPTY_TIMELINE);
  const [past, setPast] = useState<Timeline[]>([]);
  const [future, setFuture] = useState<Timeline[]>([]);
  const [assets, setAssets] = useState<EditorAsset[]>([]);
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pxPerSec, setPxPerSec] = useState(60);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<"midia" | "texto" | "ia">("midia");
  const [job, setJob] = useState<Job | null>(null);
  const [lang, setLang] = useState("pt");
  const [narration, setNarration] = useState("");
  const [voice, setVoice] = useState("Kore");
  const [imgPrompt, setImgPrompt] = useState("");
  const [scenePrompt, setScenePrompt] = useState("");
  const [sceneSeconds, setSceneSeconds] = useState(5);
  const [sceneJobs, setSceneJobs] = useState<SceneRow[]>([]);
  const sceneJobsRef = useRef(sceneJobs);
  sceneJobsRef.current = sceneJobs;
  const followingRef = useRef<string | null>(null);
  const [aiPreview, setAiPreview] = useState<{ url: string; final: boolean } | null>(null);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);
  const total = totalDuration(timeline);

  // ───── Engine lifecycle ─────
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new VideoEngine(canvasRef.current, aspect);
    engine.onTime = (t) => setTime(t);
    engine.onEnded = () => setPlaying(false);
    engineRef.current = engine;
    return () => { engine.destroy(); engineRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { engineRef.current?.setAspect(aspect); }, [aspect]);
  useEffect(() => { engineRef.current?.setTimeline(timeline); }, [timeline]);
  useEffect(() => () => { for (const u of urls.current.values()) URL.revokeObjectURL(u); }, []);

  // ───── Media loading ─────
  const ensureMedia = useCallback(async (asset: EditorAsset): Promise<Blob | null> => {
    let blob = blobs.current.get(asset.id) ?? null;
    if (!blob) {
      const { data, error } = await supabase.storage.from(BUCKET).download(asset.path);
      if (error || !data) return null;
      blob = data;
      blobs.current.set(asset.id, blob);
    }
    if (!urls.current.has(asset.id)) {
      const url = URL.createObjectURL(blob);
      urls.current.set(asset.id, url);
      if (asset.kind === "image") setThumbs((m) => new Map(m).set(asset.id, url));
    }
    engineRef.current?.addMedia(asset.id, asset.kind, urls.current.get(asset.id)!);
    return blob;
  }, []);

  const loadAssets = useCallback(async () => {
    const { data, error } = await supabase.from("creator_assets").select("id, name, asset_type, storage_path, metadata").eq("project_id", projectId).not("storage_path", "is", null).order("created_at", { ascending: false }).limit(300);
    if (error) { toast.error("Não foi possível ler seus arquivos."); return []; }
    const list: EditorAsset[] = (data ?? []).filter((r) => r.storage_path && ["video", "image", "audio"].includes(r.asset_type)).map((r) => {
      const meta = (r.metadata && typeof r.metadata === "object" && !Array.isArray(r.metadata) ? r.metadata : {}) as Record<string, unknown>;
      return { id: r.id, name: r.name, kind: r.asset_type as MediaKind, path: r.storage_path!, duration: typeof meta.duration === "number" ? meta.duration : null };
    });
    setAssets(list);
    return list;
  }, [projectId]);

  const openProject = useCallback(async (row: ProjectRow, list: EditorAsset[]) => {
    engineRef.current?.pause();
    setPlaying(false);
    setCurrent(row.id);
    setName(row.name);
    const asp = isAspect(row.aspect) ? row.aspect : "9:16";
    setAspect(asp);
    const t = parseTimeline(row.timeline, new Set(list.map((a) => a.id)));
    setTimeline(t);
    setPast([]); setFuture([]); setSelectedId(null); setTime(0);
    setSaveState("saved");
    const used = new Set([...t.clips.map((c) => c.assetId), ...t.audio.map((a) => a.assetId)]);
    await Promise.all(list.filter((a) => used.has(a.id)).map((a) => ensureMedia(a)));
    engineRef.current?.seek(0);
  }, [ensureMedia]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const list = await loadAssets();
      const { data } = await supabase.from("creator_projects").select("id, name, aspect, timeline, updated_at").eq("project_id", projectId).eq("kind", "video").order("updated_at", { ascending: false }).limit(50);
      if (!alive) return;
      const rows = (data ?? []) as ProjectRow[];
      setProjects(rows);
      const first = rows.find((r) => r.id === initialProjectId) ?? rows[0];
      if (first) await openProject(first, list);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [projectId, initialProjectId, loadAssets, openProject]);

  // ───── Editing with undo ─────
  const tlRef = useRef(timeline);
  tlRef.current = timeline;
  const pastRef = useRef(past);
  pastRef.current = past;
  const futureRef = useRef(future);
  futureRef.current = future;
  const commit = useCallback((next: Timeline, before?: Timeline) => {
    const base = before ?? tlRef.current;
    if (base === next) return;
    setPast([...pastRef.current.slice(-99), base]);
    setFuture([]);
    setTimeline(next);
    setSaveState("dirty");
  }, []);
  const live = useCallback((next: Timeline) => setTimeline(next), []);
  const undo = useCallback(() => {
    const p = pastRef.current;
    if (!p.length) return;
    setFuture([tlRef.current, ...futureRef.current].slice(0, 100));
    setTimeline(p[p.length - 1]!);
    setPast(p.slice(0, -1));
    setSaveState("dirty");
  }, []);
  const redo = useCallback(() => {
    const f = futureRef.current;
    if (!f.length) return;
    setPast([...pastRef.current, tlRef.current]);
    setTimeline(f[0]!);
    setFuture(f.slice(1));
    setSaveState("dirty");
  }, []);

  // ───── Saving (automatic) ─────
  const save = useCallback(async () => {
    setSaveState("saving");
    const payload = { project_id: projectId, kind: "video", name: name.trim() || "Vídeo sem título", aspect, format: aspect, timeline: timeline as unknown as Json, status: "draft" };
    if (current) {
      const { error } = await supabase.from("creator_projects").update(payload).eq("id", current);
      if (error) { setSaveState("error"); return; }
      setProjects((ps) => ps.map((p) => (p.id === current ? { ...p, name: payload.name, aspect, timeline: payload.timeline } : p)));
    } else {
      const { data, error } = await supabase.from("creator_projects").insert(payload).select("id, name, aspect, timeline, updated_at").single();
      if (error || !data) { setSaveState("error"); return; }
      setCurrent(data.id);
      setProjects((ps) => [data as ProjectRow, ...ps]);
    }
    setSaveState("saved");
  }, [projectId, name, aspect, timeline, current]);

  useEffect(() => {
    if (saveState !== "dirty") return;
    const id = setTimeout(() => void save(), 1500);
    return () => clearTimeout(id);
  }, [saveState, save, timeline, name, aspect]);

  const newProject = async () => {
    if (saveState === "dirty") await save();
    engineRef.current?.pause();
    setPlaying(false);
    setCurrent(null); setName("Vídeo sem título"); setTimeline(EMPTY_TIMELINE); setPast([]); setFuture([]); setSelectedId(null); setTime(0);
    setSaveState("idle");
  };

  // ───── Upload ─────
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    const ctrl = new AbortController();
    setJob({ kind: "upload", label: "Enviando arquivos", progress: 0, abort: ctrl });
    const added: EditorAsset[] = [];
    for (let i = 0; i < list.length; i++) {
      if (ctrl.signal.aborted) break;
      const file = list[i]!;
      const kind = kindOf(file.type);
      if (!kind) { toast.error(`${file.name}: tipo de arquivo não aceito.`); continue; }
      if (file.size > 200 * 1024 * 1024) { toast.error(`${file.name}: maior que 200 MB.`); continue; }
      const url = URL.createObjectURL(file);
      const duration = kind === "image" ? null : await mediaDuration(url, kind);
      const safe = file.name.normalize("NFD").replace(/[^\w.-]+/g, "-").slice(-80);
      const path = `${projectId}/${uid()}-${safe}`;
      const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) { URL.revokeObjectURL(url); toast.error(up.error.message.includes("row-level") ? "Seu papel neste projeto só permite ver." : `${file.name}: falha no envio.`); continue; }
      const { data, error } = await supabase.from("creator_assets").insert({ project_id: projectId, creator_project_id: current, name: file.name.slice(0, 120), asset_type: kind, storage_path: path, source: "upload", metadata: { duration, size: file.size, mime: file.type } }).select("id").single();
      if (error || !data) { URL.revokeObjectURL(url); toast.error(`${file.name}: falha ao registrar.`); continue; }
      const asset: EditorAsset = { id: data.id, kind, name: file.name.slice(0, 120), path, duration };
      blobs.current.set(asset.id, file);
      urls.current.set(asset.id, url);
      if (kind === "image") setThumbs((m) => new Map(m).set(asset.id, url));
      engineRef.current?.addMedia(asset.id, kind, url);
      added.push(asset);
      setJob((j) => (j ? { ...j, progress: (i + 1) / list.length } : j));
    }
    setJob(null);
    if (fileRef.current) fileRef.current.value = "";
    if (!added.length) return;
    setAssets((a) => [...added, ...a]);
    // Put visual files straight on the timeline, in the order chosen.
    let t = timeline;
    for (const a of added) {
      if (a.kind === "audio") t = addAudio(t, uid(), a, 0, "music");
      else t = { ...t, clips: [...t.clips, newClip(uid(), a)] };
    }
    commit(t);
    toast.success(`${added.length} arquivo(s) na linha do tempo.`);
  };

  const addAssetToTimeline = async (a: EditorAsset) => {
    const blob = await ensureMedia(a);
    if (!blob) { toast.error("Não foi possível abrir o arquivo."); return; }
    let duration = a.duration;
    if (duration == null && a.kind !== "image") {
      duration = await mediaDuration(urls.current.get(a.id)!, a.kind === "video" ? "video" : "audio");
      if (duration != null) setAssets((list) => list.map((x) => (x.id === a.id ? { ...x, duration } : x)));
    }
    const asset = { ...a, duration };
    if (a.kind === "audio") commit(addAudio(timeline, uid(), asset, time, "music"));
    else {
      const hit = locate(timeline, time);
      const idx = hit ? hit.index + 1 : timeline.clips.length;
      const clips = [...timeline.clips];
      clips.splice(idx, 0, newClip(uid(), asset));
      commit({ ...timeline, clips });
    }
  };

  // ───── Transport + tools ─────
  const togglePlay = useCallback(() => {
    const e = engineRef.current;
    if (!e) return;
    if (e.playing) { e.pause(); setPlaying(false); } else { e.play(); setPlaying(e.playing); }
  }, []);
  const seek = useCallback((t: number) => engineRef.current?.seek(t), []);
  const split = useCallback(() => {
    const next = splitAt(timeline, time, uid());
    if (next === timeline) { toast.message("Coloque o cursor no meio de um corte de vídeo para dividir."); return; }
    commit(next);
  }, [timeline, time, commit]);
  const del = useCallback(() => { if (selectedId) { commit(removeItem(timeline, selectedId)); setSelectedId(null); } }, [selectedId, timeline, commit]);
  const dup = useCallback(() => { if (selectedId) commit(duplicateClip(timeline, selectedId, uid())); }, [selectedId, timeline, commit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement)?.isContentEditable) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      else if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (!mod && e.key.toLowerCase() === "s") { e.preventDefault(); split(); }
      else if (e.key === "Delete" || e.key === "Backspace") { if (selectedId) { e.preventDefault(); del(); } }
      else if (e.key === "ArrowLeft") { e.preventDefault(); seek(time - (e.shiftKey ? 1 : 0.1)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); seek(time + (e.shiftKey ? 1 : 0.1)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, undo, redo, split, del, seek, time, selectedId]);

  // ───── AI: automatic captions ─────
  const autoCaptions = async () => {
    const videoClips = timeline.clips.map((c, i) => ({ c, start: clipStarts(timeline)[i]!, asset: assetMap.get(c.assetId) })).filter((x) => x.asset?.kind === "video");
    if (!videoClips.length) { toast.error("Coloque pelo menos um vídeo com fala na linha do tempo."); return; }
    const token = await authHeader();
    if (!token) { toast.error("Entre na sua conta."); return; }
    const ctrl = new AbortController();
    setJob({ kind: "captions", label: "Ouvindo o áudio", progress: 0, abort: ctrl });
    try {
      type W = { start: number; end: number; wav: Blob };
      const windows: W[] = [];
      for (const { c, start, asset } of videoClips) {
        const blob = await ensureMedia(asset!);
        if (!blob) continue;
        if (!decoded.current.has(asset!.id)) decoded.current.set(asset!.id, await decodeMono16k(blob));
        const samples = decoded.current.get(asset!.id);
        if (!samples) continue;
        const slice = samples.subarray(Math.floor(c.in * CAPTION_RATE), Math.floor(c.out * CAPTION_RATE));
        for (const w of speechWindows(rmsEnvelope(slice, 0.05), 0.05)) {
          if (w.silent) continue;
          windows.push({ start: start + w.start, end: start + w.end, wav: encodeWav(slice.subarray(Math.floor(w.start * CAPTION_RATE), Math.floor(w.end * CAPTION_RATE))) });
        }
      }
      if (!windows.length) { toast.message("Não encontrei fala nos vídeos da linha do tempo."); return; }
      setJob((j) => (j ? { ...j, label: `Transcrevendo ${windows.length} trecho(s)` } : j));
      const segments: { start: number; end: number; text: string }[] = [];
      let done = 0, stopped: string | null = null;
      const queue = [...windows];
      const worker = async () => {
        while (queue.length && !stopped && !ctrl.signal.aborted) {
          const w = queue.shift()!;
          for (let attempt = 0; attempt < 3; attempt++) {
            const form = new FormData();
            form.append("projectId", projectId);
            form.append("language", lang);
            form.append("file", new File([w.wav], "trecho.wav", { type: "audio/wav" }));
            const res = await fetch("/api/creator/transcribe", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, signal: ctrl.signal });
            const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string; stop?: boolean; retryable?: boolean };
            if (res.ok) { if (body.text?.trim()) segments.push({ start: w.start, end: w.end, text: body.text }); break; }
            if (body.stop || !body.retryable || attempt === 2) { if (body.stop || !body.retryable) stopped = body.error ?? "Falha na transcrição."; break; }
            await new Promise((r) => setTimeout(r, attempt === 0 ? 5000 : 15000));
          }
          done++;
          setJob((j) => (j ? { ...j, progress: done / windows.length } : j));
        }
      };
      await Promise.all([worker(), worker()]);
      if (ctrl.signal.aborted) return;
      if (stopped && !segments.length) { toast.error(stopped); return; }
      const caps = captionsFromSegments(segments.sort((a, b) => a.start - b.start), uid);
      commit(replaceCaptions(timeline, 0, total, caps));
      if (stopped) toast.error(`${stopped} Parte das legendas foi criada.`);
      else toast.success(`${caps.length} legenda(s) criadas. Revise o texto na faixa Legendas.`);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("Não foi possível gerar as legendas.");
    } finally {
      setJob(null);
    }
  };

  // ───── AI: narration ─────
  const narrate = async () => {
    const text = narration.trim();
    if (text.length < 3) { toast.error("Escreva o texto da narração."); return; }
    const token = await authHeader();
    if (!token) { toast.error("Entre na sua conta."); return; }
    setJob({ kind: "narration", label: "Gravando a narração", progress: 0.3 });
    try {
      const res = await fetch("/api/creator/narrate", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ projectId, text, voice }) });
      const body = (await res.json().catch(() => ({}))) as { asset?: { id: string; name: string; storage_path: string }; error?: string };
      if (!res.ok || !body.asset) { toast.error(body.error ?? "Não foi possível criar a narração."); return; }
      const asset: EditorAsset = { id: body.asset.id, name: body.asset.name, kind: "audio", path: body.asset.storage_path, duration: null };
      await ensureMedia(asset);
      asset.duration = await mediaDuration(urls.current.get(asset.id)!, "audio");
      if (asset.duration) void supabase.from("creator_assets").update({ metadata: { duration: asset.duration, voice, chars: text.length } }).eq("id", asset.id);
      setAssets((a) => [asset, ...a]);
      commit(addAudio(timeline, uid(), asset, time, "narration"));
      setNarration("");
      toast.success("Narração adicionada na faixa Áudio.");
    } finally {
      setJob(null);
    }
  };

  // ───── AI: image as a clip ─────
  const insertClipAtCursor = (asset: EditorAsset) => {
    const t = tlRef.current;
    const hit = locate(t, time);
    const clips = [...t.clips];
    clips.splice(hit ? hit.index + 1 : clips.length, 0, newClip(uid(), asset));
    commit({ ...t, clips });
  };
  const genImageClip = async () => {
    if (imgPrompt.trim().length < 3) { toast.error("Descreva a imagem."); return; }
    setJob({ kind: "image", label: "Criando a imagem", progress: 0.3 });
    try {
      const url = await generateImage({ projectId, prompt: imgPrompt.trim(), aspect }, (u, final) => setAiPreview({ url: u, final }));
      const asset = await saveImageAsset(projectId, await dataUrlToBlob(url), `IA — ${imgPrompt.trim().slice(0, 40)}`, "ai_image", current);
      await ensureMedia(asset);
      setAssets((a) => [asset, ...a]);
      insertClipAtCursor(asset);
      setImgPrompt("");
      toast.success("Imagem criada e colocada na linha do tempo.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível criar a imagem."); }
    finally { setJob(null); setAiPreview(null); }
  };

  // ───── AI: scene (short video clip) ─────
  const loadSceneJobs = useCallback(async () => {
    const { data } = await supabase.from("creator_scene_jobs").select("id, status, progress, prompt, asset_id, error_message, created_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(8);
    setSceneJobs((data ?? []) as SceneRow[]);
  }, [projectId]);
  useEffect(() => { void loadSceneJobs(); }, [loadSceneJobs]);
  // Keep unfinished scenes moving even after the user stopped following them: the server
  // advances the job and stores the MP4 when it is ready. The one being followed is skipped.
  const hasPendingScene = sceneJobs.some((s) => s.status === "queued" || s.status === "in_progress");
  useEffect(() => {
    if (!hasPendingScene) return;
    const timer = setInterval(() => {
      const pending = sceneJobsRef.current.filter((s) => (s.status === "queued" || s.status === "in_progress") && s.id !== followingRef.current);
      if (!pending.length) return;
      void Promise.all(pending.map((s) => pollScene(projectId, s.id).catch(() => null))).then((results) => {
        const done = results.filter(Boolean) as Array<{ job: SceneJob & { asset_id?: string | null }; asset: { id: string } | null }>;
        if (!done.length) return;
        setSceneJobs((list) => list.map((s) => {
          const r = done.find((d) => d.job.id === s.id);
          return r ? { ...s, status: r.job.status, progress: r.job.progress, asset_id: r.asset?.id ?? r.job.asset_id ?? s.asset_id, error_message: r.job.error_message ?? s.error_message } : s;
        }));
        if (done.some((d) => d.job.status === "completed")) toast.success("Uma cena ficou pronta. Veja em “Minhas cenas”.");
      });
    }, 10000);
    return () => clearInterval(timer);
  }, [hasPendingScene, projectId]);

  const placeScene = async (row: SceneRow) => {
    if (!row.asset_id) return;
    let asset = assetMap.get(row.asset_id);
    if (!asset) asset = (await loadAssets()).find((a) => a.id === row.asset_id);
    if (!asset) { toast.error("O arquivo da cena não foi encontrado."); return; }
    const blob = await ensureMedia(asset);
    if (!blob) { toast.error("Não foi possível abrir a cena."); return; }
    if (!asset.duration) {
      const duration = await mediaDuration(urls.current.get(asset.id)!, "video");
      if (duration) {
        asset = { ...asset, duration };
        const fixed = asset;
        setAssets((list) => list.map((a) => (a.id === fixed.id ? fixed : a)));
        void supabase.from("creator_assets").update({ metadata: { duration, scene_job: row.id } }).eq("id", asset.id);
      }
    }
    insertClipAtCursor(asset);
    toast.success("Cena colocada na linha do tempo.");
  };

  const genScene = async () => {
    if (scenePrompt.trim().length < 3) { toast.error("Descreva a cena."); return; }
    const sel = timeline.clips.find((c) => c.id === selectedId);
    const startImage = sel && assetMap.get(sel.assetId)?.kind === "image" ? sel.assetId : null;
    const ctrl = new AbortController();
    setJob({ kind: "scene", label: startImage ? "Animando a imagem selecionada" : "Criando a cena", progress: 0.02, abort: ctrl });
    try {
      const created = await createScene({ projectId, prompt: scenePrompt.trim(), aspect: aspect === "16:9" ? "16:9" : "9:16", seconds: sceneSeconds, imageAssetId: startImage });
      followingRef.current = created.id;
      void loadSceneJobs();
      const stored = await waitScene(projectId, created.id, (p, st) => setJob((j) => (j ? { ...j, progress: Math.max(0.03, p), label: st === "queued" ? "Na fila do gerador" : "Criando a cena (1 a 3 minutos)" } : j)), ctrl.signal);
      const asset: EditorAsset = { id: stored.id, kind: "video", name: stored.name, path: stored.storage_path, duration: null };
      await ensureMedia(asset);
      asset.duration = await mediaDuration(urls.current.get(asset.id)!, "video");
      if (asset.duration) void supabase.from("creator_assets").update({ metadata: { duration: asset.duration, scene_job: created.id } }).eq("id", asset.id);
      setAssets((a) => [asset, ...a]);
      insertClipAtCursor(asset);
      setScenePrompt("");
      toast.success("Cena pronta e colocada na linha do tempo.");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") toast.message("Você parou de acompanhar. A cena continua sendo feita e aparece em “Minhas cenas” quando ficar pronta.");
      else toast.error(e instanceof Error ? e.message : "Não foi possível criar a cena.");
    } finally { followingRef.current = null; setJob(null); void loadSceneJobs(); }
  };

  // ───── Export ─────
  const exportVideo = async () => {
    const e = engineRef.current;
    if (!e || total <= 0) { toast.error("A linha do tempo está vazia."); return; }
    const missing = [...timeline.clips.map((c) => c.assetId), ...timeline.audio.map((a) => a.assetId)].filter((id) => !e.hasMedia(id));
    for (const id of new Set(missing)) { const a = assetMap.get(id); if (a) await ensureMedia(a); }
    const ctrl = new AbortController();
    setJob({ kind: "export", label: "Gravando o vídeo", progress: 0, abort: ctrl });
    setPlaying(true);
    try {
      const out = await e.export((p) => setJob((j) => (j ? { ...j, progress: p } : j)), ctrl.signal);
      if (!out) return;
      const a = document.createElement("a");
      const url = URL.createObjectURL(out.blob);
      a.href = url;
      a.download = `${(name.trim() || "video").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "-")}-${aspect.replace(":", "x")}.${out.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success(out.ext === "mp4" ? "Vídeo MP4 baixado." : "Vídeo baixado em WebM (este navegador não grava MP4).");
    } catch {
      toast.error("Este navegador não consegue exportar vídeo. Use o Chrome ou o Edge no computador.");
    } finally {
      setPlaying(false);
      setJob(null);
    }
  };

  // ───── Attention checks (existing rules) ─────
  const checks = useMemo(() => {
    const texts = timeline.texts.filter((t) => t.role === "text");
    const caps = timeline.texts.filter((t) => t.role === "caption");
    const late = texts.filter((t) => t.end >= total * 0.7);
    return buildAttentionChecks({
      mediaCount: timeline.clips.length, ...(total > 0 ? { videoDurationSeconds: total } : {}), firstClipDurationSeconds: timeline.clips[0] ? timeline.clips[0].out - timeline.clips[0].in : undefined,
      hookText: texts.filter((t) => t.start < 3).map((t) => t.text).join(" "), captionText: caps.map((c) => c.text).join(" "), hasCaptionTrack: caps.length > 0,
      hasCtaText: late.length > 0, ctaNearEnd: late.length > 0, ctaText: late.map((t) => t.text).join(" "), cutIntervalSeconds: 3, clipCount: timeline.clips.length,
    });
  }, [timeline, total]);

  const { w, h } = ASPECTS[aspect];
  const busy = Boolean(job);

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/30 p-3">
        <select aria-label="Abrir vídeo" value={current ?? ""} onChange={async (e) => { const row = projects.find((p) => p.id === e.target.value); if (row) { if (saveState === "dirty") await save(); await openProject(row, assets); } }} className="h-9 max-w-[200px] rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          {!current ? <option value="">Novo vídeo</option> : null}
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" onClick={() => void newProject()} disabled={busy} className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-xs text-slate-200 disabled:opacity-40"><FilePlus2 size={14} />Novo</button>
        <input aria-label="Nome do vídeo" value={name} onChange={(e) => { setName(e.target.value.slice(0, 80)); setSaveState("dirty"); }} className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-3 text-sm text-white sm:max-w-xs" />
        <div className="flex gap-1" role="group" aria-label="Formato">
          {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
            <button key={a} type="button" title={ASPECTS[a].use} onClick={() => { setAspect(a); setSaveState("dirty"); }} className={`h-9 rounded-lg border px-2.5 text-xs ${aspect === a ? "border-red-400/60 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300"}`}>{a}</button>
          ))}
        </div>
        <button type="button" aria-label="Desfazer" onClick={undo} disabled={!past.length} className="h-9 rounded-lg border border-white/10 px-2 text-slate-200 disabled:opacity-30"><Undo2 size={15} /></button>
        <button type="button" aria-label="Refazer" onClick={redo} disabled={!future.length} className="h-9 rounded-lg border border-white/10 px-2 text-slate-200 disabled:opacity-30"><Redo2 size={15} /></button>
        <span className="text-[11px] text-slate-500" aria-live="polite">{saveState === "saving" ? "Salvando…" : saveState === "saved" ? "Salvo" : saveState === "dirty" ? "Alterações não salvas" : saveState === "error" ? "Erro ao salvar" : ""}</span>
        <button type="button" onClick={() => void exportVideo()} disabled={busy || total <= 0} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white disabled:opacity-40"><Download size={14} />Exportar vídeo</button>
      </div>

      {job ? (
        <div className="flex items-center gap-3 rounded-xl border border-red-400/20 bg-red-500/[.06] px-4 py-2.5 text-xs text-red-100" role="status">
          <Loader2 size={14} className="animate-spin" />
          <span>{job.label}{job.kind === "export" ? " — deixe esta aba aberta; leva o tempo do vídeo." : ""}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-red-500 transition-all" style={{ width: `${Math.round(job.progress * 100)}%` }} /></div>
          <span className="tabular-nums">{Math.round(job.progress * 100)}%</span>
          {job.abort ? <button type="button" onClick={() => job.abort?.abort()} className="inline-flex items-center gap-1 rounded border border-white/20 px-2 py-0.5"><X size={12} />Cancelar</button> : null}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_300px]">
        {/* Left panel */}
        <aside className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-white/5 p-1 text-xs" role="tablist">
            {([["midia", "Mídia", Film], ["texto", "Texto", Type], ["ia", "IA", Sparkles]] as const).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={panel === id} type="button" onClick={() => setPanel(id)} className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 ${panel === id ? "bg-red-500/20 text-red-100" : "text-slate-400"}`}><Icon size={13} />{label}</button>
            ))}
          </div>

          {panel === "midia" ? (
            <div className="space-y-3">
              <input ref={fileRef} type="file" multiple accept="video/*,image/*,audio/*" className="hidden" onChange={(e) => void upload(e.target.files)} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-white/20 py-5 text-xs text-slate-300 hover:border-red-400/40 disabled:opacity-40"><Upload size={18} />Enviar vídeos, fotos ou músicas<span className="text-[10px] text-slate-500">até 200 MB cada</span></button>
              <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto">
                {assets.map((a) => (
                  <button key={a.id} type="button" onClick={() => void addAssetToTimeline(a)} title="Adicionar na linha do tempo" className="group relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-slate-900 bg-cover bg-center text-left" style={{ backgroundImage: thumbs.get(a.id) ? `url(${thumbs.get(a.id)})` : undefined }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <span className="absolute left-1.5 top-1.5 text-slate-300">{a.kind === "video" ? <Film size={13} /> : a.kind === "audio" ? (a.name.startsWith("Narração") ? <Mic size={13} /> : <Music size={13} />) : null}</span>
                    <span className="absolute bottom-1 left-1.5 right-1.5 truncate text-[10px] text-white">{a.name}</span>
                    <span className="absolute right-1.5 top-1.5 hidden rounded bg-red-500 p-0.5 text-white group-hover:block"><Plus size={11} /></span>
                  </button>
                ))}
              </div>
              {!assets.length && !loading ? <p className="text-center text-[11px] text-slate-500">Nenhum arquivo ainda.</p> : null}
            </div>
          ) : null}

          {panel === "texto" ? (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500">O texto entra no ponto do cursor.</p>
              {([["titulo", "Título", "Seu título aqui"], ["destaque", "Destaque", "OFERTA ESPECIAL"], ["legenda", "Legenda", "Escreva sua frase"]] as const).map(([preset, label, sample]) => (
                <button key={preset} type="button" onClick={() => { const id = uid(); commit(addText(timeline, id, sample, time, preset)); setSelectedId(id); }} className="flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2.5 text-left text-xs text-slate-200 hover:border-red-400/40"><span>{label}</span><Plus size={13} /></button>
              ))}
              <div className="mt-4 rounded-xl border border-white/10 p-3">
                <p className="text-xs font-semibold text-white">Checagem de atenção</p>
                <p className="mt-1 text-[10px] text-slate-500">Boas práticas conhecidas; não garantem visualizações.</p>
                <ul className="mt-2 space-y-1.5">{checks.map((c) => <li key={c.id} className="flex gap-1.5 text-[11px]"><CheckCircle2 size={13} className={c.status === "ok" ? "mt-0.5 shrink-0 text-emerald-300" : "mt-0.5 shrink-0 text-amber-300"} /><span><span className="text-slate-200">{c.title}</span><span className="block text-slate-500">{c.message}</span></span></li>)}</ul>
              </div>
            </div>
          ) : null}

          {panel === "ia" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Captions size={14} className="text-red-300" />Legendas automáticas</p>
                <p className="mt-1 text-[11px] text-slate-500">Escuta a fala dos vídeos e cria as legendas no tempo certo. Gasta créditos de IA pelo tempo de fala.</p>
                <select aria-label="Idioma da fala" value={lang} onChange={(e) => setLang(e.target.value)} className="mt-2 h-8 w-full rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
                <button type="button" onClick={() => void autoCaptions()} disabled={busy} className="mt-2 w-full rounded-lg bg-red-500 py-2 text-xs font-semibold text-white disabled:opacity-40">Gerar legendas</button>
              </div>
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Mic size={14} className="text-red-300" />Narração com voz</p>
                <p className="mt-1 text-[11px] text-slate-500">Escreva o texto; a voz entra no ponto do cursor. Gasta créditos de IA.</p>
                <textarea aria-label="Texto da narração" value={narration} onChange={(e) => setNarration(e.target.value.slice(0, 1500))} rows={4} placeholder="Ex.: Cansado de bolo que não cresce? Eu te mostro o segredo." className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white" />
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500"><span>{narration.length}/1500</span></div>
                <select aria-label="Voz" value={voice} onChange={(e) => setVoice(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">{VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}</select>
                <button type="button" onClick={() => void narrate()} disabled={busy || narration.trim().length < 3} className="mt-2 w-full rounded-lg bg-red-500 py-2 text-xs font-semibold text-white disabled:opacity-40">Criar narração</button>
              </div>
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Sparkles size={14} className="text-red-300" />Criar imagem</p>
                <p className="mt-1 text-[11px] text-slate-500">Entra como um corte de 3 s no ponto do cursor. Gasta créditos de IA.</p>
                <textarea aria-label="Descrição da imagem" value={imgPrompt} onChange={(e) => setImgPrompt(e.target.value.slice(0, 2000))} rows={3} placeholder="Ex.: mesa de café da manhã com bolo de cenoura, luz suave" className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white" />
                <button type="button" onClick={() => void genImageClip()} disabled={busy || imgPrompt.trim().length < 3} className="mt-1 w-full rounded-lg bg-red-500 py-2 text-xs font-semibold text-white disabled:opacity-40">Criar imagem</button>
              </div>
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Film size={14} className="text-red-300" />Cena em vídeo com IA</p>
                <p className="mt-1 text-[11px] text-slate-500">Cria um trecho de vídeo com som (720p, {aspect === "16:9" ? "16:9" : "vertical"}). Se uma imagem estiver selecionada na linha do tempo, ela vira o começo da cena. Leva 1 a 3 minutos e gasta mais créditos.</p>
                <textarea aria-label="Descrição da cena" value={scenePrompt} onChange={(e) => setScenePrompt(e.target.value.slice(0, 2000))} rows={3} placeholder="Ex.: câmera se aproxima devagar de um bolo sendo cortado, vapor subindo, música acústica suave" className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white" />
                <label className="mt-1 block text-[11px] text-slate-400">Duração: {sceneSeconds} s<input type="range" min={3} max={10} value={sceneSeconds} onChange={(e) => setSceneSeconds(Number(e.target.value))} className="mt-1 w-full accent-red-500" /></label>
                <button type="button" onClick={() => void genScene()} disabled={busy || scenePrompt.trim().length < 3} className="mt-1 w-full rounded-lg bg-red-500 py-2 text-xs font-semibold text-white disabled:opacity-40">Criar cena</button>
              </div>
              {sceneJobs.length ? (
                <div className="rounded-xl border border-white/10 p-3" aria-label="Minhas cenas">
                  <p className="text-xs font-semibold text-white">Minhas cenas</p>
                  <p className="mt-1 text-[11px] text-slate-500">As cenas continuam sendo feitas mesmo se você parar de acompanhar.</p>
                  <ul className="mt-2 space-y-2">
                    {sceneJobs.map((s) => {
                      const placed = Boolean(s.asset_id && timeline.clips.some((c) => c.assetId === s.asset_id));
                      return (
                        <li key={s.id} className="rounded-lg border border-white/10 bg-black/30 p-2">
                          <p className="line-clamp-2 text-[11px] text-slate-200">{s.prompt}</p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                            <span className={s.status === "failed" ? "text-amber-300" : s.status === "completed" ? "text-emerald-300" : "text-slate-400"}>
                              {SCENE_STATUS[s.status]}{s.status === "in_progress" || s.status === "queued" ? ` · ${s.progress}%` : ""}
                            </span>
                            {s.status === "completed" && s.asset_id ? (
                              placed ? <span className="text-slate-500">Na linha do tempo</span> : <button type="button" onClick={() => void placeScene(s)} disabled={busy} className="rounded border border-red-500/40 px-2 py-0.5 font-semibold text-red-200 disabled:opacity-40">Pôr na linha do tempo</button>
                            ) : s.status === "completed" ? <span className="text-slate-500">Arquivo apagado</span> : null}
                          </div>
                          {s.status === "failed" && s.error_message ? <p className="mt-1 text-[10px] text-slate-500">{s.error_message}</p> : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </aside>

        {/* Preview */}
        <section className="min-w-0 space-y-3">
          <div className="grid place-items-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_center,rgba(255,0,51,.06),transparent_60%)] p-3">
            <div className="relative overflow-hidden rounded-xl bg-black shadow-[0_0_60px_rgba(0,0,0,.6)]" style={{ aspectRatio: `${w} / ${h}`, width: "100%", maxWidth: `calc(min(62vh, 640px) * ${w} / ${h})` }}>
              <canvas ref={canvasRef} className="h-full w-full" aria-label="Prévia do vídeo" />
              {aiPreview ? <img src={aiPreview.url} alt="Prévia da IA" className={`absolute inset-0 h-full w-full object-cover ${aiPreview.final ? "" : "blur-lg"}`} /> : null}
              {loading ? <div className="absolute inset-0 grid place-items-center text-xs text-slate-400"><Loader2 className="animate-spin" /></div> : null}
              {!loading && total <= 0 ? <div className="absolute inset-0 grid place-items-center p-6 text-center text-xs text-slate-400"><div><Film className="mx-auto mb-2" />Envie um vídeo ou foto para começar.</div></div> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-label="Voltar ao início" onClick={() => seek(0)} className="h-9 rounded-lg border border-white/10 px-2.5 text-slate-200"><SkipBack size={15} /></button>
            <button type="button" aria-label={playing ? "Pausar" : "Tocar"} onClick={togglePlay} disabled={total <= 0 || job?.kind === "export"} className="h-9 rounded-lg bg-white px-4 text-black disabled:opacity-40">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <span className="font-mono text-xs tabular-nums text-slate-300">{formatTime(time)} / {formatTime(total)}</span>
            <button type="button" onClick={split} disabled={!timeline.clips.length} className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-xs text-slate-200 disabled:opacity-30"><Scissors size={14} />Dividir</button>
            <label className="ml-auto flex items-center gap-2 text-[11px] text-slate-400"><ZoomIn size={14} /><input aria-label="Zoom da linha do tempo" type="range" min={15} max={200} value={pxPerSec} onChange={(e) => setPxPerSec(Number(e.target.value))} className="w-28 accent-red-500" /></label>
          </div>
        </section>

        {/* Inspector */}
        <aside className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <EditorInspector timeline={timeline} assets={assetMap} selectedId={selectedId} onChange={(t) => commit(t)} onSplit={split} onDuplicate={dup} onDelete={del} />
        </aside>
      </div>

      <EditorTimeline timeline={timeline} assets={assetMap} thumbs={thumbs} time={time} selectedId={selectedId} pxPerSec={pxPerSec} onSelect={setSelectedId} onSeek={seek} onLive={live} onCommit={(before, after) => commit(after, before)} />
      <p className="text-[10px] text-slate-600">O vídeo é montado e exportado no seu navegador. Os arquivos enviados ficam guardados com segurança no seu projeto.</p>
    </div>
  );
}
