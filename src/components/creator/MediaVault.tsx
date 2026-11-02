import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AudioLines, Download, Film, Image as ImageIcon, Loader2, Pencil, Search, ShieldAlert, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { mediaDuration } from "@/lib/video-audio";
import { formatTime } from "@/services/video-timeline";
import {
  EMPTY_FILTER, filterVault, formatBytes, isUsageRights, projectsUsingAsset, rightsReady, USAGE_RIGHTS, vaultTotals,
  type MediaType, type ProjectRowLite, type UsageRights, type VaultAsset, type VaultFilter,
} from "@/services/creator-library";

const BUCKET = "creator-media";
const MAX_BYTES = 200 * 1024 * 1024;
type Row = VaultAsset & { path: string; note: string | null };
type Product = { id: string; name: string };

const TYPE_LABEL: Record<MediaType, string> = { video: "Vídeo", image: "Imagem", audio: "Áudio" };
const TypeIcon = ({ type, size = 14 }: { type: MediaType; size?: number }) => (type === "video" ? <Film size={size} /> : type === "image" ? <ImageIcon size={size} /> : <AudioLines size={size} />);

function kindOf(mime: string): MediaType | null {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return null;
}
const meta = (m: unknown) => (m && typeof m === "object" && !Array.isArray(m) ? (m as Record<string, unknown>) : {});
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const writeError = (msg: string) => (msg.includes("row-level") || msg.includes("permission") ? "Seu papel neste projeto só permite ver." : msg.includes("Produto não pertence") ? "Esse produto não é deste projeto." : "Não foi possível salvar.");

export function MediaVault({ projectId }: { projectId: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<ProjectRowLite[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [readFailed, setReadFailed] = useState(false);
  const [filter, setFilter] = useState<VaultFilter>(EMPTY_FILTER);
  const [openId, setOpenId] = useState<string | null>(null);
  const [upload, setUpload] = useState<{ done: number; total: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const signUrls = useCallback(async (list: Row[]) => {
    const visual = list.map((r) => r.path);
    if (!visual.length) return;
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(visual, 3600);
    const byPath = new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
    setUrls((u) => { const next = { ...u }; for (const r of list) { const s = byPath.get(r.path); if (s) next[r.id] = s; } return next; });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const [assetsRes, productsRes, projectsRes] = await Promise.all([
      supabase.from("creator_assets").select("id, name, asset_type, storage_path, source, product_id, usage_rights, rights_note, metadata, created_at").eq("project_id", projectId).not("storage_path", "is", null).order("created_at", { ascending: false }).limit(500),
      supabase.from("products").select("id, name").eq("project_id", projectId).order("name").limit(300),
      supabase.from("creator_projects").select("id, name, kind, aspect, timeline, updated_at").eq("project_id", projectId).limit(300),
    ]);
    if (assetsRes.error) { setReadFailed(true); setLoading(false); return; }
    setReadFailed(false);
    const list: Row[] = (assetsRes.data ?? []).filter((r) => r.storage_path && ["video", "image", "audio"].includes(r.asset_type)).map((r) => {
      const m = meta(r.metadata);
      return { id: r.id, name: r.name, type: r.asset_type as MediaType, source: r.source, productId: r.product_id, rights: isUsageRights(r.usage_rights) ? r.usage_rights : "nao_informado", note: r.rights_note, createdAt: r.created_at, size: num(m.size), duration: num(m.duration), path: r.storage_path! };
    });
    setRows(list);
    setProducts((productsRes.data ?? []) as Product[]);
    setProjects((projectsRes.data ?? []) as ProjectRowLite[]);
    setLoading(false);
    void signUrls(list);
  }, [projectId, signUrls]);
  useEffect(() => { void load(); }, [load]);

  const shown = useMemo(() => filterVault(rows, filter), [rows, filter]);
  const totals = useMemo(() => vaultTotals(rows), [rows]);
  const productName = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const open = rows.find((r) => r.id === openId) ?? null;

  const patch = async (id: string, values: { name?: string; product_id?: string | null; usage_rights?: UsageRights; rights_note?: string | null }) => {
    const { error } = await supabase.from("creator_assets").update(values).eq("id", id);
    if (error) { toast.error(writeError(error.message)); return false; }
    setRows((list) => list.map((r) => (r.id === id ? {
      ...r,
      ...(values.name !== undefined ? { name: values.name } : {}),
      ...(values.product_id !== undefined ? { productId: values.product_id } : {}),
      ...(values.usage_rights !== undefined ? { rights: values.usage_rights } : {}),
      ...(values.rights_note !== undefined ? { note: values.rights_note } : {}),
    } : r)));
    return true;
  };

  const doUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    setUpload({ done: 0, total: list.length });
    let ok = 0;
    for (let i = 0; i < list.length; i++) {
      const file = list[i]!;
      const kind = kindOf(file.type);
      if (!kind) toast.error(`${file.name}: tipo de arquivo não aceito.`);
      else if (file.size > MAX_BYTES) toast.error(`${file.name}: maior que 200 MB.`);
      else {
        const local = URL.createObjectURL(file);
        const duration = kind === "image" ? null : await mediaDuration(local, kind);
        URL.revokeObjectURL(local);
        const safe = file.name.normalize("NFD").replace(/[^\w.-]+/g, "-").slice(-80);
        const path = `${projectId}/${crypto.randomUUID()}-${safe}`;
        const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (up.error) toast.error(up.error.message.includes("row-level") ? "Seu papel neste projeto só permite ver." : `${file.name}: falha no envio.`);
        else {
          const product = filter.product !== "all" && filter.product !== "none" ? filter.product : null;
          const { error } = await supabase.from("creator_assets").insert({ project_id: projectId, name: file.name.slice(0, 120), asset_type: kind, storage_path: path, source: "upload", product_id: product, metadata: { duration, size: file.size, mime: file.type } });
          if (error) { toast.error(`${file.name}: falha ao registrar.`); void supabase.storage.from(BUCKET).remove([path]); } else ok += 1;
        }
      }
      setUpload({ done: i + 1, total: list.length });
    }
    setUpload(null);
    if (fileRef.current) fileRef.current.value = "";
    if (ok) { toast.success(ok === 1 ? "Arquivo guardado no cofre." : `${ok} arquivos guardados no cofre.`); await load(); }
  };

  const remove = async (row: Row) => {
    const used = projectsUsingAsset(row.id, projects);
    const warn = used.length ? `\n\nEle está em ${used.length} projeto(s): ${used.slice(0, 3).map((p) => p.name).join(", ")}${used.length > 3 ? "…" : ""}. Lá, ele some.` : "";
    if (!window.confirm(`Apagar “${row.name}” para sempre?${warn}`)) return;
    const st = await supabase.storage.from(BUCKET).remove([row.path]);
    if (st.error) { toast.error(writeError(st.error.message)); return; }
    const { error } = await supabase.from("creator_assets").delete().eq("id", row.id);
    if (error) { toast.error(writeError(error.message)); return; }
    setRows((list) => list.filter((r) => r.id !== row.id));
    setOpenId(null);
    toast.success("Arquivo apagado.");
  };

  const download = async (row: Row) => {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(row.path, 300, { download: row.name });
    if (error || !data?.signedUrl) { toast.error("Não foi possível baixar."); return; }
    const a = document.createElement("a");
    a.href = data.signedUrl; a.rel = "noopener"; a.click();
  };

  const chip = (active: boolean) => `rounded-lg border px-3 py-1.5 text-xs ${active ? "border-red-500/50 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300 hover:border-white/25"}`;

  return (
    <div className="space-y-4">
      <section aria-label="Resumo do cofre" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Arquivos", String(totals.total)], ["Vídeos", String(totals.video)], ["Imagens", String(totals.image)], ["Áudios", String(totals.audio)],
          ["Sem direito de uso", String(totals.pendingRights)], ["Espaço usado", totals.bytesKnown ? formatBytes(totals.bytes) : "—"],
        ].map(([label, value]) => (
          <div key={label} className={`rounded-xl border p-3 ${label === "Sem direito de uso" && totals.pendingRights ? "border-amber-500/40" : "border-white/10"} bg-black/30`}>
            <p className="text-[11px] text-slate-400">{label}</p>
            <p className="mt-1 text-lg font-semibold text-white">{loading ? "…" : value}</p>
          </div>
        ))}
      </section>
      {totals.bytesKnown < totals.total && !loading ? <p className="text-[11px] text-slate-500">Espaço usado soma só os {totals.bytesKnown} arquivos com tamanho registrado.</p> : null}

      <section className="flex flex-wrap items-center gap-2" aria-label="Filtros do cofre">
        {(["all", "video", "image", "audio"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={filter.type === t} onClick={() => setFilter((f) => ({ ...f, type: t }))} className={chip(filter.type === t)}>{({ all: "Todos", video: "Vídeos", image: "Imagens", audio: "Áudios" } as const)[t]}</button>
        ))}
        <select aria-label="Produto" value={filter.product} onChange={(e) => setFilter((f) => ({ ...f, product: e.target.value }))} className="h-8 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          <option value="all">Todos os produtos</option>
          <option value="none">Sem produto</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select aria-label="Direito de uso" value={filter.rights} onChange={(e) => setFilter((f) => ({ ...f, rights: e.target.value as VaultFilter["rights"] }))} className="h-8 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          <option value="all">Qualquer direito de uso</option>
          <option value="pending">Falta informar</option>
          <option value="ready">Informado</option>
        </select>
        <label className="relative min-w-[180px] flex-1">
          <span className="sr-only">Buscar por nome</span>
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={filter.query} onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))} placeholder="Buscar por nome" className="h-8 w-full rounded-lg border border-white/10 bg-black/40 pl-8 pr-2 text-xs text-white" />
        </label>
        <input ref={fileRef} type="file" multiple accept="video/*,image/*,audio/*" className="hidden" onChange={(e) => void doUpload(e.target.files)} />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={Boolean(upload)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-500 px-3 text-xs font-semibold text-white disabled:opacity-50">
          {upload ? <><Loader2 size={14} className="animate-spin" />Enviando {upload.done}/{upload.total}</> : <><Upload size={14} />Enviar arquivos</>}
        </button>
      </section>
      {filter.product !== "all" && filter.product !== "none" ? <p className="text-[11px] text-slate-500">Arquivos enviados agora entram já ligados a “{productName.get(filter.product)}”.</p> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Arquivos do cofre">
          {loading ? <div className="grid place-items-center rounded-2xl border border-white/10 p-10 text-slate-400"><Loader2 className="animate-spin" /></div>
            : readFailed ? <p className="rounded-2xl border border-amber-500/40 p-6 text-sm text-amber-200">Não foi possível ler o cofre agora. Nada foi apagado; tente recarregar.</p>
            : !rows.length ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">
                <Upload className="mx-auto mb-2" />O cofre está vazio. Envie fotos, vídeos ou músicas — ou crie no editor, que tudo aparece aqui.
              </div>
            ) : !shown.length ? <p className="rounded-2xl border border-white/10 p-6 text-sm text-slate-400">Nenhum arquivo com esses filtros.</p>
            : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {shown.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => setOpenId(r.id)} aria-pressed={openId === r.id} aria-label={`Abrir ${r.name}`} className={`group w-full overflow-hidden rounded-xl border text-left ${openId === r.id ? "border-red-500/60" : "border-white/10 hover:border-white/25"} bg-black/30`}>
                      <div className="relative grid aspect-square place-items-center bg-black/50">
                        {r.type === "image" && urls[r.id] ? <img src={urls[r.id]} alt="" loading="lazy" className="h-full w-full object-cover" />
                          : r.type === "video" && urls[r.id] ? <video src={`${urls[r.id]}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                          : <TypeIcon type={r.type} size={28} />}
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-slate-200"><TypeIcon type={r.type} size={11} />{TYPE_LABEL[r.type]}{r.duration ? ` · ${formatTime(r.duration)}` : ""}</span>
                        {!rightsReady(r.rights) ? <span title="Direito de uso não informado" className="absolute right-1.5 top-1.5 rounded bg-black/70 p-1 text-amber-300"><ShieldAlert size={12} /></span> : null}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-xs text-white">{r.name}</p>
                        <p className="truncate text-[10px] text-slate-500">{r.productId ? productName.get(r.productId) ?? "Produto" : "Sem produto"}</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>

        <aside aria-label="Detalhes do arquivo" className="lg:sticky lg:top-20 lg:self-start">
          {open ? <AssetDetails key={open.id} row={open} url={urls[open.id]} products={products} usedIn={projectsUsingAsset(open.id, projects)} onClose={() => setOpenId(null)} onPatch={(v) => patch(open.id, v)} onDelete={() => void remove(open)} onDownload={() => void download(open)} />
            : <p className="rounded-2xl border border-white/10 p-5 text-xs text-slate-500">Toque num arquivo para renomear, ligar a um produto, informar o direito de uso, baixar ou apagar.</p>}
        </aside>
      </div>
    </div>
  );
}

function AssetDetails({ row, url, products, usedIn, onClose, onPatch, onDelete, onDownload }: {
  row: Row; url?: string | undefined; products: Product[]; usedIn: ProjectRowLite[];
  onClose: () => void; onPatch: (v: { name?: string; product_id?: string | null; usage_rights?: UsageRights; rights_note?: string | null }) => Promise<boolean>; onDelete: () => void; onDownload: () => void;
}) {
  const [name, setName] = useState(row.name);
  const [note, setNote] = useState(row.note ?? "");
  const [saving, setSaving] = useState(false);
  const run = async (v: Parameters<typeof onPatch>[0], msg: string) => { setSaving(true); const ok = await onPatch(v); setSaving(false); if (ok) toast.success(msg); };
  const editorMode = row.type === "image" ? "imagem" : "video";

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/30 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs tracking-[.18em] text-slate-400">DETALHES</p>
        <button type="button" onClick={onClose} aria-label="Fechar detalhes" className="text-slate-400 hover:text-white"><X size={16} /></button>
      </div>
      <div className="overflow-hidden rounded-xl bg-black/60">
        {row.type === "image" && url ? <img src={url} alt={row.name} className="max-h-64 w-full object-contain" />
          : row.type === "video" && url ? <video src={url} controls playsInline preload="metadata" className="max-h-64 w-full" />
          : row.type === "audio" && url ? <div className="p-3"><audio src={url} controls preload="metadata" className="w-full" /></div>
          : <div className="grid h-32 place-items-center text-slate-500"><Loader2 className="animate-spin" /></div>}
      </div>

      <label className="block text-[11px] text-slate-400">Nome
        <div className="mt-1 flex gap-1.5">
          <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white" />
          <button type="button" disabled={saving || !name.trim() || name.trim() === row.name} onClick={() => void run({ name: name.trim() }, "Nome salvo.")} aria-label="Salvar nome" className="rounded-lg border border-white/10 px-2 text-slate-200 disabled:opacity-40"><Pencil size={13} /></button>
        </div>
      </label>

      <label className="block text-[11px] text-slate-400">Produto
        <select value={row.productId ?? ""} disabled={saving} onChange={(e) => void run({ product_id: e.target.value || null }, "Produto salvo.")} className="mt-1 h-8 w-full rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          <option value="">Sem produto</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {!products.length ? <span className="mt-1 block text-[10px] text-slate-500">Cadastre produtos em Vendas → Produtos para organizar por produto.</span> : null}
      </label>

      <fieldset className="space-y-1.5">
        <legend className="flex items-center gap-1 text-[11px] text-slate-400">{rightsReady(row.rights) ? <ShieldCheck size={12} className="text-emerald-300" /> : <ShieldAlert size={12} className="text-amber-300" />}Direito de uso</legend>
        <select aria-label="Direito de uso do arquivo" value={row.rights} disabled={saving} onChange={(e) => void run({ usage_rights: e.target.value as UsageRights }, "Direito de uso salvo.")} className="h-8 w-full rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
          {(Object.keys(USAGE_RIGHTS) as UsageRights[]).map((k) => <option key={k} value={k}>{USAGE_RIGHTS[k].label}</option>)}
        </select>
        <p className="text-[10px] text-slate-500">{USAGE_RIGHTS[row.rights].hint} É você quem declara; o app não confere licenças.</p>
        <div className="flex gap-1.5">
          <input aria-label="Observação do direito de uso" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: licença nº, link do banco de imagens" className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white" />
          <button type="button" disabled={saving || note.trim() === (row.note ?? "")} onClick={() => void run({ rights_note: note.trim() || null }, "Observação salva.")} className="rounded-lg border border-white/10 px-2 text-[11px] text-slate-200 disabled:opacity-40">Salvar</button>
        </div>
      </fieldset>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-slate-500">Tipo</dt><dd className="text-slate-200">{TYPE_LABEL[row.type]}</dd>
        <dt className="text-slate-500">Tamanho</dt><dd className="text-slate-200">{formatBytes(row.size)}</dd>
        {row.type !== "image" ? <><dt className="text-slate-500">Duração</dt><dd className="text-slate-200">{row.duration ? formatTime(row.duration) : "—"}</dd></> : null}
        <dt className="text-slate-500">Origem</dt><dd className="text-slate-200">{row.source === "upload" ? "Enviado por você" : row.source.startsWith("ai_") ? "IA do app" : row.source === "image_editor" ? "Editor de imagem" : row.source}</dd>
        <dt className="text-slate-500">Guardado em</dt><dd className="text-slate-200">{new Date(row.createdAt).toLocaleDateString("pt-BR")}</dd>
        <dt className="text-slate-500">Usado em</dt><dd className="text-slate-200">{usedIn.length ? `${usedIn.length} projeto(s)` : "Nenhum projeto"}</dd>
      </dl>

      <div className="grid grid-cols-2 gap-2">
        <Link to="/creator" search={{ modo: editorMode }} className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-500/40 py-2 text-xs font-semibold text-red-100">Abrir no editor</Link>
        <button type="button" onClick={onDownload} className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 py-2 text-xs text-slate-200"><Download size={13} />Baixar</button>
      </div>
      <button type="button" onClick={onDelete} className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-amber-500/30 py-2 text-xs text-amber-200"><Trash2 size={13} />Apagar arquivo</button>
    </div>
  );
}
