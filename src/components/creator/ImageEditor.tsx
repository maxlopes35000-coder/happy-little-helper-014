import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Circle, Copy, Download, Eye, EyeOff, FilePlus2, FlipHorizontal, Image as ImageIcon, Loader2, Plus, Redo2, Send, Sparkles, Square, Trash2, Type, Undo2, Upload, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { loadImage, renderDoc } from "@/lib/image-render";
import { dataUrlToBlob, editImage, generateImage, saveImageAsset, type EditPreset } from "@/lib/creator-ai-client";
import { ASPECTS, isAspect, type Aspect, type EditorAsset } from "@/services/video-timeline";
import {
  addImageLayer, addShapeLayer, addTextLayer, duplicateLayer, EMPTY_DOC, hitTest, layerHeight, parseImageDoc, removeLayer, reorderLayer, snap, TEXT_STYLES, updateLayer,
  type ImageDoc, type Layer,
} from "@/services/image-doc";

const BUCKET = "creator-media";
const uid = () => crypto.randomUUID();
const COLORS = ["#FFFFFF", "#000000", "#0D0E12", "#FF0033", "#FFE14D", "#3DDC97", "#4DB8FF", "#FF8A00"];
type ProjectRow = { id: string; name: string; aspect: string; timeline: Json };
type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

export function ImageEditor({ projectId, initialProjectId }: { projectId: string; initialProjectId?: string | undefined }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const images = useRef(new Map<string, HTMLImageElement>());
  const blobs = useRef(new Map<string, Blob>());
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [imagesVersion, force] = useState(0); // bumps when an image finishes loading so the canvas repaints

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [name, setName] = useState("Imagem sem título");
  const [aspect, setAspect] = useState<Aspect>("1:1");
  const [doc, setDoc] = useState<ImageDoc>(EMPTY_DOC);
  const [past, setPast] = useState<ImageDoc[]>([]);
  const [future, setFuture] = useState<ImageDoc[]>([]);
  const [assets, setAssets] = useState<EditorAsset[]>([]);
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [panel, setPanel] = useState<"midia" | "texto" | "formas" | "ia">("midia");
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; final: boolean } | null>(null);
  const [prompt, setPrompt] = useState("");
  const [transparent, setTransparent] = useState(false);
  const [editPrompt, setEditPrompt] = useState("");

  const selected = doc.layers.find((l) => l.id === selectedId) ?? null;
  const { w: cw, h: ch } = ASPECTS[aspect];

  // ───── undo ─────
  const docRef = useRef(doc); docRef.current = doc;
  const pastRef = useRef(past); pastRef.current = past;
  const futureRef = useRef(future); futureRef.current = future;
  const commit = useCallback((next: ImageDoc, before?: ImageDoc) => {
    const base = before ?? docRef.current;
    if (base === next) return;
    setPast([...pastRef.current.slice(-99), base]); setFuture([]); setDoc(next); setSaveState("dirty");
  }, []);
  const undo = useCallback(() => { const p = pastRef.current; if (!p.length) return; setFuture([docRef.current, ...futureRef.current]); setDoc(p[p.length - 1]!); setPast(p.slice(0, -1)); setSaveState("dirty"); }, []);
  const redo = useCallback(() => { const f = futureRef.current; if (!f.length) return; setPast([...pastRef.current, docRef.current]); setDoc(f[0]!); setFuture(f.slice(1)); setSaveState("dirty"); }, []);

  // ───── render ─────
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = cw; c.height = ch;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const h = renderDoc(ctx, doc, aspect, images.current);
    setHeights((prev) => (JSON.stringify(prev) === JSON.stringify(h) ? prev : h));
  }, [cw, ch, doc, aspect, imagesVersion]);
  // web fonts can finish after the first paint; repaint once they are ready
  useEffect(() => { let alive = true; void document.fonts?.ready.then(() => { if (alive) force((n) => n + 1); }); return () => { alive = false; }; }, []);

  // ───── media ─────
  const ensureImage = useCallback(async (a: EditorAsset): Promise<HTMLImageElement | null> => {
    const have = images.current.get(a.id);
    if (have) return have;
    let blob = blobs.current.get(a.id);
    if (!blob) {
      const { data, error } = await supabase.storage.from(BUCKET).download(a.path);
      if (error || !data) return null;
      blob = data; blobs.current.set(a.id, blob);
    }
    const url = URL.createObjectURL(blob);
    const img = await loadImage(url).catch(() => null);
    if (!img) return null;
    images.current.set(a.id, img);
    setThumbs((m) => new Map(m).set(a.id, url));
    force((n) => n + 1);
    return img;
  }, []);

  const loadAll = useCallback(async () => {
    const { data } = await supabase.from("creator_assets").select("id, name, asset_type, storage_path").eq("project_id", projectId).eq("asset_type", "image").not("storage_path", "is", null).order("created_at", { ascending: false }).limit(200);
    const list: EditorAsset[] = (data ?? []).map((r) => ({ id: r.id, name: r.name, kind: "image", path: r.storage_path!, duration: null }));
    setAssets(list);
    for (const a of list.slice(0, 24)) void ensureImage(a);
    const { data: rows } = await supabase.from("creator_projects").select("id, name, aspect, timeline").eq("project_id", projectId).eq("kind", "image").order("updated_at", { ascending: false }).limit(50);
    setProjects((rows ?? []) as ProjectRow[]);
    const first = rows?.find((r) => r.id === initialProjectId) ?? rows?.[0];
    if (first) await open(first as ProjectRow, list);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, initialProjectId, ensureImage]);
  useEffect(() => { void loadAll(); }, [loadAll]);

  const open = async (row: ProjectRow, list = assets) => {
    setCurrent(row.id); setName(row.name); setAspect(isAspect(row.aspect) ? row.aspect : "1:1");
    const d = parseImageDoc(row.timeline, new Set(list.map((a) => a.id)));
    setDoc(d); setPast([]); setFuture([]); setSelectedId(null); setSaveState("saved");
    await Promise.all(d.layers.filter((l) => l.type === "image").map((l) => { const a = list.find((x) => x.id === (l as Extract<Layer, { type: "image" }>).assetId); return a ? ensureImage(a) : null; }));
  };

  // ───── save ─────
  const save = useCallback(async () => {
    setSaveState("saving");
    const payload = { project_id: projectId, kind: "image", name: name.trim() || "Imagem sem título", aspect, format: aspect, timeline: doc as unknown as Json, status: "draft" };
    if (current) {
      const { error } = await supabase.from("creator_projects").update(payload).eq("id", current);
      if (error) { setSaveState("error"); return; }
      setProjects((ps) => ps.map((p) => (p.id === current ? { ...p, name: payload.name, aspect, timeline: payload.timeline } : p)));
    } else {
      const { data, error } = await supabase.from("creator_projects").insert(payload).select("id, name, aspect, timeline").single();
      if (error || !data) { setSaveState("error"); return; }
      setCurrent(data.id); setProjects((ps) => [data as ProjectRow, ...ps]);
    }
    setSaveState("saved");
  }, [projectId, name, aspect, doc, current]);
  useEffect(() => { if (saveState !== "dirty") return; const t = setTimeout(() => void save(), 1500); return () => clearTimeout(t); }, [saveState, save, doc, name, aspect]);

  // ───── add things ─────
  const addAssetLayer = async (a: EditorAsset, mode: "contain" | "cover" = "contain") => {
    const img = await ensureImage(a);
    if (!img) { toast.error("Não foi possível abrir a imagem."); return; }
    const id = uid();
    commit(addImageLayer(docRef.current, id, a.id, img.naturalWidth, img.naturalHeight, aspect, mode, a.name.slice(0, 30)));
    setSelectedId(id);
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("Enviando imagens");
    try {
      for (const file of [...files]) {
        if (!file.type.startsWith("image/")) { toast.error(`${file.name}: envie só imagens.`); continue; }
        if (file.size > 30 * 1024 * 1024) { toast.error(`${file.name}: maior que 30 MB.`); continue; }
        const asset = await saveImageAsset(projectId, file, file.name, "upload", current);
        blobs.current.set(asset.id, file);
        setAssets((l) => [asset, ...l]);
        await addAssetLayer(asset, docRef.current.layers.length ? "contain" : "cover");
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha no envio."); }
    finally { setBusy(null); if (fileRef.current) fileRef.current.value = ""; }
  };

  // ───── AI ─────
  const runGenerate = async () => {
    if (prompt.trim().length < 3) { toast.error("Descreva a imagem."); return; }
    setBusy("Criando a imagem"); setPreview(null);
    try {
      const url = await generateImage({ projectId, prompt: prompt.trim(), aspect, transparent }, (u, final) => setPreview({ url: u, final }));
      const asset = await saveImageAsset(projectId, await dataUrlToBlob(url), `IA — ${prompt.trim().slice(0, 40)}`, "ai_image", current);
      setAssets((l) => [asset, ...l]);
      await addAssetLayer(asset, transparent ? "contain" : "cover");
      toast.success("Imagem criada e colocada no design.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível criar a imagem."); }
    finally { setBusy(null); setPreview(null); }
  };

  const runEdit = async (preset: EditPreset) => {
    if (!selected || selected.type !== "image") { toast.error("Selecione uma imagem no design."); return; }
    if (preset === "custom" && editPrompt.trim().length < 3) { toast.error("Descreva a mudança."); return; }
    const src = assets.find((a) => a.id === selected.assetId);
    if (!src) return;
    await ensureImage(src);
    const blob = blobs.current.get(src.id);
    if (!blob) { toast.error("Não foi possível abrir a imagem."); return; }
    setBusy(preset === "remove_bg" ? "Tirando o fundo" : preset === "enhance" ? "Melhorando a foto" : "Editando a imagem"); setPreview(null);
    try {
      const url = await editImage({ projectId, preset, prompt: editPrompt.trim(), image: blob }, (u, final) => setPreview({ url: u, final }));
      const label = preset === "remove_bg" ? "sem fundo" : preset === "enhance" ? "melhorada" : "editada";
      const asset = await saveImageAsset(projectId, await dataUrlToBlob(url), `${src.name.replace(/\.[a-z]+$/i, "")} — ${label}`, `ai_${preset}`, current);
      setAssets((l) => [asset, ...l]);
      const img = await ensureImage(asset);
      if (img) commit(updateLayer(docRef.current, selected.id, { assetId: asset.id, ar: img.naturalHeight / img.naturalWidth } as Partial<Layer>));
      toast.success(preset === "remove_bg" ? "Fundo removido. A original continua na sua mídia." : "Pronto. A original continua na sua mídia.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível editar."); }
    finally { setBusy(null); setPreview(null); }
  };

  // ───── export ─────
  const renderBlob = async (type: "image/png" | "image/jpeg"): Promise<Blob> => {
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    renderDoc(c.getContext("2d")!, doc, aspect, images.current);
    return new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error("export"))), type, 0.92));
  };
  const fileBase = () => `${(name.trim() || "imagem").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "-")}-${aspect.replace(":", "x")}`;
  const exportFile = async (type: "image/png" | "image/jpeg") => {
    const b = await renderBlob(type);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `${fileBase()}.${type === "image/png" ? "png" : "jpg"}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const sendToVideo = async () => {
    setBusy("Enviando para o editor de vídeo");
    try {
      await saveImageAsset(projectId, await renderBlob("image/png"), `${name.trim() || "Imagem"} (design)`, "image_editor", current);
      toast.success("Pronto: a imagem está na Mídia do editor de vídeo.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao enviar."); }
    finally { setBusy(null); }
  };

  // ───── canvas interaction ─────
  const toFrac = (e: { clientX: number; clientY: number }) => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const onStageDown = (e: React.PointerEvent) => {
    const p = toFrac(e);
    const hit = hitTest(doc, aspect, p.x, p.y, heights);
    setSelectedId(hit?.id ?? null);
    if (!hit) return;
    dragMove(e, hit);
  };
  const dragMove = (e: React.PointerEvent, layer: Layer) => {
    e.preventDefault(); e.stopPropagation();
    const base = doc, start = toFrac(e);
    const halfW = layer.w / 2, halfH = layerHeight(layer, aspect, heights[layer.id]) / 2;
    let last = base;
    const move = (ev: PointerEvent) => {
      const p = toFrac(ev);
      const s = ev.shiftKey ? { x: layer.x + p.x - start.x, y: layer.y + p.y - start.y, guides: { v: [], h: [] } } : snap(layer.x + p.x - start.x, layer.y + p.y - start.y, halfW, halfH);
      setGuides(s.guides);
      last = updateLayer(base, layer.id, { x: s.x, y: s.y });
      setDoc(last);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); setGuides({ v: [], h: [] }); if (last !== base) commit(last, base); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const dragResize = (e: React.PointerEvent, layer: Layer) => {
    e.preventDefault(); e.stopPropagation();
    const base = doc;
    const r = stageRef.current!.getBoundingClientRect();
    const cx = r.left + layer.x * r.width, cy = r.top + layer.y * r.height;
    const d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
    let last = base;
    const move = (ev: PointerEvent) => {
      const k = Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0;
      last = updateLayer(base, layer.id, layer.type === "text" ? { w: layer.w * k, size: layer.size * k } as Partial<Layer> : { w: layer.w * k });
      setDoc(last);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); if (last !== base) commit(last, base); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const dragRotate = (e: React.PointerEvent, layer: Layer) => {
    e.preventDefault(); e.stopPropagation();
    const base = doc;
    const r = stageRef.current!.getBoundingClientRect();
    const cx = r.left + layer.x * r.width, cy = r.top + layer.y * r.height;
    let last = base;
    const move = (ev: PointerEvent) => {
      let deg = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      if (!ev.shiftKey) { const s = Math.round(deg / 15) * 15; if (Math.abs(s - deg) < 4) deg = s; }
      last = updateLayer(base, layer.id, { rotation: deg });
      setDoc(last);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); if (last !== base) commit(last, base); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (mod && e.key.toLowerCase() === "d" && selectedId) { e.preventDefault(); const id = uid(); commit(duplicateLayer(docRef.current, selectedId, id)); setSelectedId(id); }
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) { e.preventDefault(); commit(removeLayer(docRef.current, selectedId)); setSelectedId(null); }
      else if (selectedId && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const l = docRef.current.layers.find((x) => x.id === selectedId);
        if (!l) return;
        const s = e.shiftKey ? 0.02 : 0.002;
        const dx = e.key === "ArrowLeft" ? -s : e.key === "ArrowRight" ? s : 0, dy = e.key === "ArrowUp" ? -s : e.key === "ArrowDown" ? s : 0;
        commit(updateLayer(docRef.current, selectedId, { x: l.x + dx, y: l.y + dy }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, commit, selectedId]);

  const selBox = useMemo(() => {
    if (!selected || selected.hidden) return null;
    const h = layerHeight(selected, aspect, heights[selected.id]);
    return { left: `${(selected.x - selected.w / 2) * 100}%`, top: `${(selected.y - h / 2) * 100}%`, width: `${selected.w * 100}%`, height: `${h * 100}%`, transform: `rotate(${selected.rotation}deg)` };
  }, [selected, aspect, heights]);

  const set = (patch: Partial<Layer>) => selected && commit(updateLayer(doc, selected.id, patch));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/30 p-3">
        <select aria-label="Abrir imagem" value={current ?? ""} onChange={async (e) => { const row = projects.find((p) => p.id === e.target.value); if (row) { if (saveState === "dirty") await save(); await open(row); } }} className="h-9 max-w-[200px] rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          {!current ? <option value="">Nova imagem</option> : null}
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" onClick={async () => { if (saveState === "dirty") await save(); setCurrent(null); setName("Imagem sem título"); setDoc(EMPTY_DOC); setPast([]); setFuture([]); setSelectedId(null); setSaveState("idle"); }} className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-xs text-slate-200"><FilePlus2 size={14} />Nova</button>
        <input aria-label="Nome da imagem" value={name} onChange={(e) => { setName(e.target.value.slice(0, 80)); setSaveState("dirty"); }} className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-3 text-sm text-white sm:max-w-xs" />
        <div className="flex gap-1" role="group" aria-label="Formato">
          {(Object.keys(ASPECTS) as Aspect[]).map((a) => <button key={a} type="button" title={ASPECTS[a].use} onClick={() => { setAspect(a); setSaveState("dirty"); }} className={`h-9 rounded-lg border px-2.5 text-xs ${aspect === a ? "border-red-400/60 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300"}`}>{a}</button>)}
        </div>
        <button type="button" aria-label="Desfazer" onClick={undo} disabled={!past.length} className="h-9 rounded-lg border border-white/10 px-2 text-slate-200 disabled:opacity-30"><Undo2 size={15} /></button>
        <button type="button" aria-label="Refazer" onClick={redo} disabled={!future.length} className="h-9 rounded-lg border border-white/10 px-2 text-slate-200 disabled:opacity-30"><Redo2 size={15} /></button>
        <span className="text-[11px] text-slate-500">{saveState === "saving" ? "Salvando…" : saveState === "saved" ? "Salvo" : saveState === "dirty" ? "Alterações não salvas" : saveState === "error" ? "Erro ao salvar" : ""}</span>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => void sendToVideo()} disabled={!doc.layers.length || Boolean(busy)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs text-slate-100 disabled:opacity-40"><Send size={14} />Usar no vídeo</button>
          <button type="button" onClick={() => void exportFile("image/jpeg")} disabled={!doc.layers.length} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs text-slate-100 disabled:opacity-40">JPG</button>
          <button type="button" onClick={() => void exportFile("image/png")} disabled={!doc.layers.length} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white disabled:opacity-40"><Download size={14} />Baixar PNG</button>
        </div>
      </div>

      {busy ? <div role="status" className="flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-500/[.06] px-4 py-2.5 text-xs text-red-100"><Loader2 size={14} className="animate-spin" />{busy}… pode levar até um minuto.</div> : null}

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_300px]">
        <aside className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="mb-3 grid grid-cols-4 gap-1 rounded-lg bg-white/5 p-1 text-[11px]" role="tablist">
            {([["midia", "Mídia", ImageIcon], ["texto", "Texto", Type], ["formas", "Formas", Square], ["ia", "IA", Sparkles]] as const).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={panel === id} type="button" onClick={() => setPanel(id)} className={`inline-flex flex-col items-center gap-0.5 rounded-md py-1.5 ${panel === id ? "bg-red-500/20 text-red-100" : "text-slate-400"}`}><Icon size={13} />{label}</button>
            ))}
          </div>
          {panel === "midia" ? (
            <div className="space-y-3">
              <input ref={fileRef} type="file" multiple accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files)} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)} className="flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-white/20 py-5 text-xs text-slate-300 hover:border-red-400/40 disabled:opacity-40"><Upload size={18} />Enviar fotos</button>
              <div className="grid max-h-[460px] grid-cols-3 gap-1.5 overflow-y-auto">
                {assets.map((a) => (
                  <button key={a.id} type="button" title={`Adicionar: ${a.name}`} onClick={() => void addAssetLayer(a)} onMouseEnter={() => void ensureImage(a)} className="group relative aspect-square overflow-hidden rounded-md border border-white/10 bg-slate-900 bg-contain bg-center bg-no-repeat [background-image:linear-gradient(45deg,#1a1a1f_25%,transparent_25%,transparent_75%,#1a1a1f_75%),linear-gradient(45deg,#1a1a1f_25%,transparent_25%,transparent_75%,#1a1a1f_75%)] [background-position:0_0,6px_6px] [background-size:12px_12px]">
                    {thumbs.get(a.id) ? <img src={thumbs.get(a.id)} alt={a.name} className="absolute inset-0 h-full w-full object-contain" /> : null}
                    <span className="absolute right-1 top-1 rounded bg-red-500 p-0.5 text-white"><Plus size={10} /></span>
                  </button>
                ))}
              </div>
              <label className="block text-[11px] text-slate-400">Cor de fundo
                <div className="mt-1.5 flex flex-wrap gap-1.5">{COLORS.map((c) => <button key={c} type="button" aria-label={`Fundo ${c}`} onClick={() => commit({ ...doc, background: c })} className={`h-6 w-6 rounded-full border ${doc.background === c ? "border-red-400 ring-2 ring-red-500/50" : "border-white/20"}`} style={{ background: c }} />)}
                  <input type="color" aria-label="Outra cor de fundo" value={doc.background} onChange={(e) => commit({ ...doc, background: e.target.value.toUpperCase() })} className="h-6 w-8 rounded bg-transparent" /></div>
              </label>
            </div>
          ) : null}
          {panel === "texto" ? (
            <div className="space-y-2">
              {([["titulo", "Título forte", "SEU TÍTULO", 0.15], ["oferta", "Faixa de oferta", "OFERTA ESPECIAL", 0.82], ["preco", "Preço", "R$ 47", 0.68], ["texto", "Texto comum", "Escreva aqui", 0.5]] as const).map(([style, label, sample, y]) => (
                <button key={style} type="button" onClick={() => { const id = uid(); commit(addTextLayer(doc, id, sample, style, y)); setSelectedId(id); }} className="flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2.5 text-left text-xs text-slate-200 hover:border-red-400/40"><span style={{ fontWeight: TEXT_STYLES[style].weight }}>{label}</span><Plus size={13} /></button>
              ))}
            </div>
          ) : null}
          {panel === "formas" ? (
            <div className="grid grid-cols-3 gap-2">
              {([["rect", "Retângulo", Square], ["circle", "Círculo", Circle], ["pill", "Selo", Square]] as const).map(([shape, label, Icon]) => (
                <button key={shape} type="button" onClick={() => { const id = uid(); commit(addShapeLayer(doc, id, shape)); setSelectedId(id); }} className="flex flex-col items-center gap-1 rounded-lg border border-white/10 py-3 text-[11px] text-slate-300 hover:border-red-400/40"><Icon size={16} />{label}</button>
              ))}
            </div>
          ) : null}
          {panel === "ia" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Sparkles size={14} className="text-red-300" />Criar imagem</p>
                <p className="mt-1 text-[11px] text-slate-500">Descreva a cena. Sai no formato {aspect}. Gasta créditos de IA.</p>
                <textarea aria-label="Descrição da imagem" value={prompt} onChange={(e) => setPrompt(e.target.value.slice(0, 2000))} rows={4} placeholder="Ex.: bolo de cenoura com cobertura de chocolate numa mesa de madeira, luz de janela, foto profissional" className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white" />
                <label className="mt-1 flex items-center gap-2 text-[11px] text-slate-400"><input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />Fundo transparente (para recortes e selos)</label>
                <button type="button" onClick={() => void runGenerate()} disabled={Boolean(busy) || prompt.trim().length < 3} className="mt-2 w-full rounded-lg bg-red-500 py-2 text-xs font-semibold text-white disabled:opacity-40">Criar imagem</button>
              </div>
              <div className="rounded-xl border border-white/10 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white"><Wand2 size={14} className="text-red-300" />Foto selecionada</p>
                <p className="mt-1 text-[11px] text-slate-500">{selected?.type === "image" ? "A original continua guardada na sua mídia." : "Clique numa foto no design primeiro."}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void runEdit("remove_bg")} disabled={Boolean(busy) || selected?.type !== "image"} className="rounded-lg border border-white/15 py-2 text-[11px] text-slate-100 disabled:opacity-40">Tirar fundo</button>
                  <button type="button" onClick={() => void runEdit("enhance")} disabled={Boolean(busy) || selected?.type !== "image"} className="rounded-lg border border-white/15 py-2 text-[11px] text-slate-100 disabled:opacity-40">Melhorar foto</button>
                </div>
                <textarea aria-label="Mudança na foto" value={editPrompt} onChange={(e) => setEditPrompt(e.target.value.slice(0, 1000))} rows={2} placeholder="Ex.: troque o fundo por uma cozinha clara" className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white" />
                <button type="button" onClick={() => void runEdit("custom")} disabled={Boolean(busy) || selected?.type !== "image" || editPrompt.trim().length < 3} className="mt-1 w-full rounded-lg border border-red-400/40 py-2 text-[11px] text-red-100 disabled:opacity-40">Editar com IA</button>
              </div>
            </div>
          ) : null}
        </aside>

        <section className="min-w-0">
          <div className="grid place-items-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_center,rgba(255,0,51,.06),transparent_60%)] p-4">
            <div ref={stageRef} onPointerDown={onStageDown} className="relative touch-none select-none overflow-hidden rounded-lg shadow-[0_0_60px_rgba(0,0,0,.6)]" style={{ aspectRatio: `${cw} / ${ch}`, width: "100%", maxWidth: `calc(min(66vh, 680px) * ${cw} / ${ch})` }}>
              <canvas ref={canvasRef} className="pointer-events-none h-full w-full" aria-label="Prévia da imagem" />
              {guides.v.map((g) => <div key={`v${g}`} className="pointer-events-none absolute top-0 bottom-0 w-px bg-red-500/80" style={{ left: `${g * 100}%` }} />)}
              {guides.h.map((g) => <div key={`h${g}`} className="pointer-events-none absolute left-0 right-0 h-px bg-red-500/80" style={{ top: `${g * 100}%` }} />)}
              {selBox && selected ? (
                <div className="absolute border-2 border-red-500/90 shadow-[0_0_0_1px_rgba(0,0,0,.5)]" style={selBox} onPointerDown={(e) => dragMove(e, selected)}>
                  <span onPointerDown={(e) => dragResize(e, selected)} aria-label="Redimensionar" className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-red-500" />
                  <span onPointerDown={(e) => dragResize(e, selected)} className="absolute -left-2 -top-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-red-500" />
                  <span onPointerDown={(e) => dragRotate(e, selected)} aria-label="Girar" className="absolute -top-7 left-1/2 h-4 w-4 -translate-x-1/2 cursor-grab rounded-full border-2 border-white bg-red-500" />
                </div>
              ) : null}
              {preview ? <img src={preview.url} alt="Prévia da IA" className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-[filter] ${preview.final ? "" : "blur-lg"}`} /> : null}
              {!doc.layers.length && !preview ? <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center text-xs text-slate-400"><div><ImageIcon className="mx-auto mb-2" />Envie uma foto, escreva um texto ou crie uma imagem com IA.</div></div> : null}
            </div>
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-600">Arraste para mover · alça vermelha do canto para tamanho · bolinha de cima para girar · Shift desliga o encaixe · Ctrl D duplica</p>
        </section>

        <aside className="space-y-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          {selected ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-white">{selected.type === "image" ? "Imagem" : selected.type === "text" ? "Texto" : "Forma"}</p>
              {selected.type === "text" ? (
                <>
                  <textarea aria-label="Texto" value={selected.text} onChange={(e) => set({ text: e.target.value } as Partial<Layer>)} rows={3} className="w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white" />
                  <Swatches label="Cor" value={selected.color} onPick={(c) => set({ color: c } as Partial<Layer>)} />
                  <div className="flex flex-wrap gap-1.5">
                    {([400, 700, 900] as const).map((w) => <Chip key={w} on={selected.weight === w} onClick={() => set({ weight: w } as Partial<Layer>)}>{w === 400 ? "Normal" : w === 700 ? "Negrito" : "Extra"}</Chip>)}
                    <Chip on={selected.uppercase} onClick={() => set({ uppercase: !selected.uppercase } as Partial<Layer>)}>AA</Chip>
                    <Chip on={selected.stroke} onClick={() => set({ stroke: !selected.stroke } as Partial<Layer>)}>Contorno</Chip>
                    <Chip on={selected.box} onClick={() => set({ box: !selected.box } as Partial<Layer>)}>Faixa</Chip>
                  </div>
                  {selected.box ? <Swatches label="Cor da faixa" value={selected.boxColor} onPick={(c) => set({ boxColor: c } as Partial<Layer>)} /> : null}
                  <div className="flex gap-1.5">{(["left", "center", "right"] as const).map((a) => <Chip key={a} on={selected.align === a} onClick={() => set({ align: a } as Partial<Layer>)}>{a === "left" ? "Esquerda" : a === "center" ? "Centro" : "Direita"}</Chip>)}</div>
                  <Range label="Tamanho da letra" min={10} max={300} value={selected.size * 1000} onChange={(v) => set({ size: v / 1000 } as Partial<Layer>)} />
                </>
              ) : null}
              {selected.type === "image" ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip on={selected.flipX} onClick={() => set({ flipX: !selected.flipX } as Partial<Layer>)}><FlipHorizontal size={11} className="inline" /> Espelhar</Chip>
                    <Chip on={selected.shadow} onClick={() => set({ shadow: !selected.shadow } as Partial<Layer>)}>Sombra</Chip>
                    <Chip on={false} onClick={() => set({ x: 0.5, y: 0.5, w: Math.max(1, (ch / selected.ar) / cw), rotation: 0 })}>Preencher quadro</Chip>
                  </div>
                  <Range label="Cantos arredondados" min={0} max={50} value={selected.radius * 100} onChange={(v) => set({ radius: v / 100 } as Partial<Layer>)} />
                  <Range label={`Brilho ${selected.filters.brightness}%`} min={40} max={160} value={selected.filters.brightness} onChange={(v) => set({ filters: { ...selected.filters, brightness: v } } as Partial<Layer>)} />
                  <Range label={`Contraste ${selected.filters.contrast}%`} min={40} max={160} value={selected.filters.contrast} onChange={(v) => set({ filters: { ...selected.filters, contrast: v } } as Partial<Layer>)} />
                  <Range label={`Saturação ${selected.filters.saturation}%`} min={0} max={200} value={selected.filters.saturation} onChange={(v) => set({ filters: { ...selected.filters, saturation: v } } as Partial<Layer>)} />
                  <Range label="Desfoque" min={0} max={30} value={selected.filters.blur} onChange={(v) => set({ filters: { ...selected.filters, blur: v } } as Partial<Layer>)} />
                </>
              ) : null}
              {selected.type === "shape" ? (
                <>
                  <Swatches label="Cor" value={selected.color} onPick={(c) => set({ color: c } as Partial<Layer>)} />
                  <Range label="Altura" min={5} max={300} value={selected.ar * 100} onChange={(v) => set({ ar: v / 100 } as Partial<Layer>)} />
                </>
              ) : null}
              <Range label={`Transparência ${Math.round((1 - selected.opacity) * 100)}%`} min={0} max={100} value={(1 - selected.opacity) * 100} onChange={(v) => set({ opacity: 1 - v / 100 })} />
              <Range label={`Girar ${Math.round(selected.rotation)}°`} min={0} max={359} value={selected.rotation} onChange={(v) => set({ rotation: v })} />
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                <IconBtn label="Para frente" onClick={() => commit(reorderLayer(doc, selected.id, 1))}><ArrowUp size={13} /></IconBtn>
                <IconBtn label="Para trás" onClick={() => commit(reorderLayer(doc, selected.id, -1))}><ArrowDown size={13} /></IconBtn>
                <IconBtn label="Duplicar" onClick={() => { const id = uid(); commit(duplicateLayer(doc, selected.id, id)); setSelectedId(id); }}><Copy size={13} /></IconBtn>
                <IconBtn label="Apagar" onClick={() => { commit(removeLayer(doc, selected.id)); setSelectedId(null); }}><Trash2 size={13} /></IconBtn>
              </div>
            </div>
          ) : <p className="text-xs text-slate-500">Clique numa camada no design para ajustar.</p>}

          <div className="border-t border-white/10 pt-3">
            <p className="mb-2 text-[11px] font-semibold text-slate-300">Camadas</p>
            <ul className="space-y-1">
              {[...doc.layers].reverse().map((l) => (
                <li key={l.id} className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] ${l.id === selectedId ? "bg-red-500/15 text-red-100" : "text-slate-300 hover:bg-white/5"}`}>
                  <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => setSelectedId(l.id)}>{l.type === "text" ? `T · ${l.text.slice(0, 22)}` : l.type === "image" ? `▣ ${l.name}` : `◆ ${l.name}`}</button>
                  <button type="button" aria-label={l.hidden ? "Mostrar" : "Esconder"} onClick={() => commit(updateLayer(doc, l.id, { hidden: !l.hidden }))}>{l.hidden ? <EyeOff size={12} /> : <Eye size={12} />}</button>
                </li>
              ))}
              {!doc.layers.length ? <li className="text-[11px] text-slate-600">Nenhuma camada.</li> : null}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-full border px-2.5 py-1 text-[11px] ${on ? "border-red-400/60 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300 hover:border-white/25"}`}>{children}</button>;
}
function Range({ label, min, max, value, onChange }: { label: string; min: number; max: number; value: number; onChange: (v: number) => void }) {
  return <label className="block text-[11px] text-slate-400">{label}<input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-red-500" /></label>;
}
function Swatches({ label, value, onPick }: { label: string; value: string; onPick: (c: string) => void }) {
  return <div><p className="mb-1 text-[11px] text-slate-400">{label}</p><div className="flex flex-wrap items-center gap-1.5">{COLORS.map((c) => <button key={c} type="button" aria-label={`${label} ${c}`} onClick={() => onPick(c)} className={`h-6 w-6 rounded-full border ${value === c ? "border-red-400 ring-2 ring-red-500/50" : "border-white/20"}`} style={{ background: c }} />)}<input type="color" aria-label={`${label}: outra`} value={value} onChange={(e) => onPick(e.target.value.toUpperCase())} className="h-6 w-8 rounded bg-transparent" /></div></div>;
}
function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="rounded-lg border border-white/10 p-2 text-slate-200 hover:border-white/25">{children}</button>;
}
