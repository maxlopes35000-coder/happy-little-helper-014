import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Copy, Film, Image as ImageIcon, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { ASPECTS, EMPTY_TIMELINE, formatTime, isAspect } from "@/services/video-timeline";
import { EMPTY_DOC } from "@/services/image-doc";
import { nextVersionName, summarizeProject, validateProjectName, type ProjectRowLite } from "@/services/creator-library";

type Row = ProjectRowLite & { created_at: string };
const writeError = (msg: string) => (msg.includes("row-level") || msg.includes("permission") ? "Seu papel neste projeto só permite ver." : "Não foi possível salvar.");
const modeOf = (kind: string) => (kind === "image" ? "imagem" : "video") as "imagem" | "video";

function when(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "agora";
  if (diff < 3_600_000) return `há ${Math.floor(diff / 60_000)} min`;
  if (diff < 86_400_000) return `há ${Math.floor(diff / 3_600_000)} h`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export function CreatorProjects({ projectId }: { projectId: string }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [existing, setExisting] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [readFailed, setReadFailed] = useState(false);
  const [kind, setKind] = useState<"all" | "video" | "image">("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [p, a] = await Promise.all([
      supabase.from("creator_projects").select("id, name, kind, aspect, timeline, updated_at, created_at").eq("project_id", projectId).order("updated_at", { ascending: false }).limit(300),
      supabase.from("creator_assets").select("id").eq("project_id", projectId).not("storage_path", "is", null).limit(2000),
    ]);
    if (p.error || a.error) { setReadFailed(true); setLoading(false); return; }
    setReadFailed(false);
    setRows((p.data ?? []) as Row[]);
    setExisting(new Set((a.data ?? []).map((r) => r.id)));
    setLoading(false);
  }, [projectId]);
  useEffect(() => { void load(); }, [load]);

  const shown = useMemo(() => {
    const q = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    return rows.filter((r) => (kind === "all" || (kind === "image" ? r.kind === "image" : r.kind !== "image")) && (!q || r.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q)));
  }, [rows, kind, query]);
  const counts = useMemo(() => ({ video: rows.filter((r) => r.kind !== "image").length, image: rows.filter((r) => r.kind === "image").length }), [rows]);

  const create = async (k: "video" | "image") => {
    setBusy("new");
    const aspect = k === "image" ? "1:1" : "9:16";
    const payload = { project_id: projectId, kind: k, name: k === "image" ? "Imagem sem título" : "Vídeo sem título", aspect, format: aspect, status: "draft", timeline: (k === "image" ? EMPTY_DOC : EMPTY_TIMELINE) as unknown as Json };
    const { data, error } = await supabase.from("creator_projects").insert(payload).select("id").single();
    setBusy(null);
    if (error || !data) { toast.error(writeError(error?.message ?? "")); return; }
    void navigate({ to: "/creator", search: { modo: modeOf(k), projeto: data.id } });
  };

  const rename = async () => {
    if (!editing) return;
    const err = validateProjectName(editing.name);
    if (err) { toast.error(err); return; }
    setBusy(editing.id);
    const { error } = await supabase.from("creator_projects").update({ name: editing.name.trim() }).eq("id", editing.id);
    setBusy(null);
    if (error) { toast.error(writeError(error.message)); return; }
    setRows((list) => list.map((r) => (r.id === editing.id ? { ...r, name: editing.name.trim() } : r)));
    setEditing(null);
    toast.success("Nome salvo.");
  };

  const saveVersion = async (row: Row) => {
    setBusy(row.id);
    const name = nextVersionName(row.name, rows.map((r) => r.name));
    const aspect = isAspect(row.aspect) ? row.aspect : row.kind === "image" ? "1:1" : "9:16";
    const { data, error } = await supabase.from("creator_projects").insert({ project_id: projectId, kind: row.kind === "image" ? "image" : "video", name, aspect, format: aspect, status: "draft", timeline: row.timeline as Json }).select("id, name, kind, aspect, timeline, updated_at, created_at").single();
    setBusy(null);
    if (error || !data) { toast.error(writeError(error?.message ?? "")); return; }
    setRows((list) => [data as Row, ...list]);
    toast.success(`Cópia salva como “${name}”. O original não mudou.`);
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Apagar o projeto “${row.name}”? Os arquivos usados nele continuam no Cofre de mídia.`)) return;
    setBusy(row.id);
    const { error } = await supabase.from("creator_projects").delete().eq("id", row.id);
    setBusy(null);
    if (error) { toast.error(writeError(error.message)); return; }
    setRows((list) => list.filter((r) => r.id !== row.id));
    toast.success("Projeto apagado.");
  };

  const chip = (active: boolean) => `rounded-lg border px-3 py-1.5 text-xs ${active ? "border-red-500/50 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300 hover:border-white/25"}`;

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center gap-2" aria-label="Filtros de projetos">
        <button type="button" aria-pressed={kind === "all"} onClick={() => setKind("all")} className={chip(kind === "all")}>Todos ({rows.length})</button>
        <button type="button" aria-pressed={kind === "video"} onClick={() => setKind("video")} className={chip(kind === "video")}>Vídeos ({counts.video})</button>
        <button type="button" aria-pressed={kind === "image"} onClick={() => setKind("image")} className={chip(kind === "image")}>Imagens ({counts.image})</button>
        <label className="relative min-w-[180px] flex-1">
          <span className="sr-only">Buscar projeto</span>
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar projeto" className="h-8 w-full rounded-lg border border-white/10 bg-black/40 pl-8 pr-2 text-xs text-white" />
        </label>
        <button type="button" onClick={() => void create("video")} disabled={busy === "new"} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white disabled:opacity-50"><Plus size={14} />Novo vídeo</button>
        <button type="button" onClick={() => void create("image")} disabled={busy === "new"} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/40 px-3 text-xs font-semibold text-red-100 disabled:opacity-50"><Plus size={14} />Nova imagem</button>
      </section>

      {loading ? <div className="grid place-items-center rounded-2xl border border-white/10 p-10 text-slate-400"><Loader2 className="animate-spin" /></div>
        : readFailed ? <p className="rounded-2xl border border-amber-500/40 p-6 text-sm text-amber-200">Não foi possível ler seus projetos agora. Tente recarregar.</p>
        : !rows.length ? <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400"><Film className="mx-auto mb-2" />Você ainda não tem projetos. Crie um vídeo ou uma imagem acima.</div>
        : !shown.length ? <p className="rounded-2xl border border-white/10 p-6 text-sm text-slate-400">Nenhum projeto com esses filtros.</p>
        : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Lista de projetos">
            {shown.map((r) => {
              const s = summarizeProject(r, existing);
              const isImage = s.kind === "image";
              const aspect = isAspect(r.aspect) ? ASPECTS[r.aspect] : null;
              return (
                <li key={r.id} className="flex flex-col rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/50 text-red-300">{isImage ? <ImageIcon size={20} /> : <Film size={20} />}</div>
                    <div className="min-w-0 flex-1">
                      {editing?.id === r.id ? (
                        <form onSubmit={(e) => { e.preventDefault(); void rename(); }} className="flex gap-1.5">
                          <input autoFocus aria-label="Novo nome" value={editing.name} maxLength={120} onChange={(e) => setEditing({ id: r.id, name: e.target.value })} className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white" />
                          <button type="submit" disabled={busy === r.id} className="rounded-lg bg-red-500 px-2 text-xs font-semibold text-white">OK</button>
                          <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/10 px-2 text-xs text-slate-300">Cancelar</button>
                        </form>
                      ) : <p className="truncate text-sm font-semibold text-white" title={r.name}>{r.name}</p>}
                      <p className="mt-0.5 text-[11px] text-slate-400">{isImage ? "Imagem" : "Vídeo"} · {r.aspect}{aspect ? ` (${aspect.label})` : ""} · editado {when(r.updated_at)}</p>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg border border-white/10 p-2"><dt className="text-[10px] text-slate-500">{isImage ? "Camadas" : "Cortes"}</dt><dd className="text-sm font-semibold text-white">{s.items}</dd></div>
                    <div className="rounded-lg border border-white/10 p-2"><dt className="text-[10px] text-slate-500">Textos</dt><dd className="text-sm font-semibold text-white">{s.texts}</dd></div>
                    <div className="rounded-lg border border-white/10 p-2"><dt className="text-[10px] text-slate-500">Duração</dt><dd className="text-sm font-semibold text-white">{s.durationSec ? formatTime(s.durationSec) : "—"}</dd></div>
                  </dl>
                  {s.missingFiles ? <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-300"><AlertTriangle size={12} />{s.missingFiles} arquivo(s) usado(s) aqui foram apagados do cofre.</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2 pt-1">
                    <Link to="/creator" search={{ modo: modeOf(r.kind), projeto: r.id }} className="flex-1 rounded-lg bg-red-500 py-2 text-center text-xs font-semibold text-white">Abrir</Link>
                    <button type="button" aria-label={`Renomear ${r.name}`} onClick={() => setEditing({ id: r.id, name: r.name })} className="rounded-lg border border-white/10 px-2.5 text-slate-200"><Pencil size={14} /></button>
                    <button type="button" aria-label={`Salvar versão de ${r.name}`} title="Salvar uma cópia como nova versão" disabled={busy === r.id} onClick={() => void saveVersion(r)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[11px] text-slate-200 disabled:opacity-40"><Copy size={14} />Versão</button>
                    <button type="button" aria-label={`Apagar ${r.name}`} disabled={busy === r.id} onClick={() => void remove(r)} className="rounded-lg border border-amber-500/30 px-2.5 text-amber-200 disabled:opacity-40"><Trash2 size={14} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      <p className="text-[11px] text-slate-500">“Versão” guarda uma cópia do projeto do jeito que está agora; você continua editando o original.</p>
    </div>
  );
}
