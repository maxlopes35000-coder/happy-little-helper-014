import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Wand2, Copy, Eraser, RectangleHorizontal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { generateImage, editImage, dataUrlToBlob, saveImageAsset } from "@/lib/creator-ai-client";
import { IMAGE_ASPECTS, IMAGE_MODEL_LABEL, IMAGE_PURPOSES, buildImagePrompt, imagePromptProblem, sanitizeFields } from "@/services/promax-factory";

const card = "rounded-2xl border border-white/10 bg-white/[.02] p-4";
const input = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white";
type Run = { id: string; mode: string; purpose: string; aspect: string; prompt: string; model: string; created_at: string; brief_id: string | null; asset_id: string | null; creator_assets: { storage_path: string | null } | null };

export function FactoryImage({ pid }: { pid: string }) {
  const qc = useQueryClient();
  const briefs = useQuery({ queryKey: ["briefs", pid], queryFn: async () => { const { data, error } = await supabase.from("production_briefs").select("id, title, product_id, fields, status, version, approved_at, updated_at").eq("project_id", pid).order("updated_at", { ascending: false }).limit(100); if (error) throw error; return data; } });
  const memory = useQuery({ queryKey: ["factory-memory", pid], queryFn: async () => { const { data, error } = await supabase.from("factory_memory_items").select("id, kind, name, details, product_id, created_at").eq("project_id", pid).order("created_at", { ascending: false }).limit(300); if (error) throw error; return data; } });
  const runs = useQuery({ queryKey: ["factory-images", pid], queryFn: async () => {
    const { data, error } = await supabase.from("factory_image_runs").select("id, mode, purpose, aspect, prompt, model, created_at, brief_id, asset_id, creator_assets(storage_path)").eq("project_id", pid).order("created_at", { ascending: false }).limit(60);
    if (error) throw error;
    const rows = data as unknown as Run[];
    const paths = rows.map((r) => r.creator_assets?.storage_path).filter((p): p is string => !!p);
    const urls: Record<string, string> = {};
    if (paths.length) { const { data: s } = await supabase.storage.from("creator-media").createSignedUrls(paths, 3600); s?.forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; }); }
    return rows.map((r) => ({ ...r, url: r.creator_assets?.storage_path ? urls[r.creator_assets.storage_path] ?? null : null }));
  } });

  const [purpose, setPurpose] = useState("anuncio"); const [briefId, setBriefId] = useState(""); const [mem, setMem] = useState<string[]>([]);
  const [country, setCountry] = useState(""); const [aspect, setAspect] = useState<string>("1:1"); const [extra, setExtra] = useState(""); const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState<{ url: string; final: boolean } | null>(null);
  const brief = briefs.data?.find((b) => b.id === briefId);
  const compose = () => setPrompt(buildImagePrompt({ purpose, brief: brief ? sanitizeFields(brief.fields) : undefined, memory: memory.data?.filter((m) => mem.includes(m.id)), extra, country, aspect }));
  const problem = imagePromptProblem(prompt);

  const run = useMutation({
    mutationFn: async (o: { mode: "texto" | "variacao" | "fundo"; prompt: string; aspect: string; parentId?: string | null; sourceUrl?: string | null }) => {
      setPreview(null);
      const onFrame = (url: string, final: boolean) => setPreview({ url, final });
      const url = o.mode === "fundo" && o.sourceUrl
        ? await editImage({ projectId: pid, preset: "remove_bg", image: await (await fetch(o.sourceUrl)).blob() }, onFrame)
        : await generateImage({ projectId: pid, prompt: o.prompt, aspect: o.aspect }, onFrame);
      const asset = await saveImageAsset(pid, await dataUrlToBlob(url), `PROMAX — ${o.prompt.slice(0, 40)}`, o.mode === "fundo" ? "ai_edit" : "ai_image");
      const { error } = await supabase.from("factory_image_runs").insert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", brief_id: briefId || null, asset_id: asset.id, parent_id: o.parentId ?? null, mode: o.mode, purpose, aspect: o.aspect, prompt: o.prompt.slice(0, 2000), model: IMAGE_MODEL_LABEL });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["factory-images", pid] }),
  });

  return <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
    <div className={`${card} space-y-2`}>
      <label className="block text-xs text-slate-400">Finalidade<select className={`${input} mt-1`} value={purpose} onChange={(e) => setPurpose(e.target.value)}>{IMAGE_PURPOSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className="block text-xs text-slate-400">Production Brief (opcional)<select className={`${input} mt-1`} value={briefId} onChange={(e) => setBriefId(e.target.value)}><option value="">Nenhum</option>{briefs.data?.map((b) => <option key={b.id} value={b.id}>{b.title}{b.status === "aprovado" ? " · aprovado" : ""}</option>)}</select></label>
      {!!memory.data?.length && <fieldset className="text-xs text-slate-400"><legend>Manter da memória (até 4)</legend><div className="mt-1 max-h-32 space-y-1 overflow-auto">{memory.data.map((m) => <label key={m.id} className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={mem.includes(m.id)} disabled={!mem.includes(m.id) && mem.length >= 4} onChange={(e) => setMem(e.target.checked ? [...mem, m.id] : mem.filter((x) => x !== m.id))} />{m.name}</label>)}</div></fieldset>}
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-xs text-slate-400">Proporção<select className={`${input} mt-1`} value={aspect} onChange={(e) => setAspect(e.target.value)}>{IMAGE_ASPECTS.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="block text-xs text-slate-400">Adaptar para país<input className={`${input} mt-1`} placeholder="ex.: Portugal" maxLength={40} value={country} onChange={(e) => setCountry(e.target.value)} /></label>
      </div>
      <label className="block text-xs text-slate-400">O que você quer ver<textarea className={`${input} mt-1 min-h-[64px]`} maxLength={600} value={extra} onChange={(e) => setExtra(e.target.value)} /></label>
      <button onClick={compose} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/20 text-sm text-white hover:bg-white/10"><Wand2 className="h-4 w-4" />Montar prompt</button>
      <label className="block text-xs text-slate-400">Prompt final (editável)<textarea className={`${input} mt-1 min-h-[120px]`} maxLength={2000} value={prompt} onChange={(e) => setPrompt(e.target.value)} /></label>
      {prompt && problem && <p className="text-xs text-amber-200">{problem}</p>}
      <button disabled={!!problem || run.isPending} onClick={() => run.mutate({ mode: "texto", prompt, aspect })} className="min-h-11 w-full rounded-xl border border-white/30 bg-white/10 text-sm font-semibold text-white disabled:opacity-40">{run.isPending ? "Gerando…" : "Gerar 1 imagem"}</button>
      <p className="text-[11px] text-slate-500">Grátis (Cloudflare), sem créditos da Lovable. Modelo: {IMAGE_MODEL_LABEL}. A imagem vai para o Cofre de mídia.</p>
      {run.error && <p className="text-xs text-red-200">{(run.error as Error).message}</p>}
    </div>
    <div className="space-y-4">
      {preview && <div className={card}><img src={preview.url} alt="Prévia da geração" className={`mx-auto max-h-[420px] rounded-xl transition ${preview.final ? "" : "blur-md"}`} /><p className="mt-2 text-center text-xs text-slate-400">{preview.final ? "Pronta e salva." : "Gerando…"}</p></div>}
      {runs.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
      {runs.error && <p className="text-sm text-red-200">Não foi possível ler o histórico.</p>}
      {runs.data && !runs.data.length && !preview && <p className={`${card} text-sm text-slate-400`}>Nenhuma imagem ainda. Monte o prompt a partir de um brief e gere a primeira.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{runs.data?.map((r) => <li key={r.id} className={card}>
        {r.url ? <img src={r.url} alt={r.prompt.slice(0, 80)} className="aspect-square w-full rounded-lg object-cover" loading="lazy" /> : <div className="aspect-square rounded-lg bg-white/5 p-3 text-xs text-slate-500">Imagem removida do cofre.</div>}
        <div className="mt-2 text-[11px] uppercase text-slate-500">{r.mode} · {r.aspect} · {new Date(r.created_at).toLocaleString("pt-BR")}</div>
        <div className="text-[11px] text-slate-500">Modelo: {r.model}</div>
        <p className="mt-1 line-clamp-3 text-xs text-slate-300" title={r.prompt}>{r.prompt}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          <button disabled={run.isPending} title="Criar variação" onClick={() => run.mutate({ mode: "variacao", prompt: r.prompt, aspect: r.aspect, parentId: r.id })} className="flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200 disabled:opacity-40"><Copy className="h-3 w-3" />Variação</button>
          <button disabled={run.isPending || !r.url} title="Remover fundo" onClick={() => run.mutate({ mode: "fundo", prompt: r.prompt, aspect: r.aspect, parentId: r.id, sourceUrl: r.url })} className="flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200 disabled:opacity-40"><Eraser className="h-3 w-3" />Fundo</button>
          <button disabled={run.isPending} title="Mesmo pedido em 9:16" onClick={() => run.mutate({ mode: "variacao", prompt: r.prompt, aspect: r.aspect === "9:16" ? "1:1" : "9:16", parentId: r.id })} className="flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200 disabled:opacity-40"><RectangleHorizontal className="h-3 w-3" />{r.aspect === "9:16" ? "1:1" : "9:16"}</button>
          <Link to="/creator" search={{ aba: "biblioteca" } as never} className="flex min-h-9 items-center rounded-lg border border-white/10 px-2 text-xs text-slate-200">Abrir no Studio</Link>
        </div>
      </li>)}</ul>
    </div>
  </div>;
}
