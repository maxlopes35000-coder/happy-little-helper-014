import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { Json } from "@/integrations/supabase/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { FactoryImage } from "../components/factory/FactoryImage";
import { FactoryInfra } from "../components/factory/FactoryInfra";
import { STUDIO_FORMATS, briefToTimeline, type StudioFormat, BRIEF_FIELDS, MEMORY_KINDS, briefReadiness, prefillFromProduct, sanitizeFields, type BriefFields, type BriefKey } from "../services/promax-factory";

const TITLE = "PROMAX AI Factory — NINJA PROMAX";
const DESCRIPTION = "Cérebro criativo: Production Brief revisável e memória de personagens, cenários e identidade visual por projeto.";
export const Route = createFileRoute("/ai-factory")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const PHASES = [["B · Brain", "em uso"], ["C · Image", "em uso"], ["D · Studio", "em uso"], ["E · Video", "bloqueado: sem IA grátis"], ["F · Motores grátis", "em uso"], ["G · Integração", "em uso"]] as const;
const card = "rounded-2xl border border-white/10 bg-white/[.02] p-4";
const input = "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white";

function Page() {
  const project = useCurrentProject(); const pid = project.data?.projectId;
  const [tab, setTab] = useState<"brief" | "memoria" | "imagem" | "infra">("brief");
  return <AppShell>
    <PageHeader eyebrow="PROMAX AI FACTORY · FASES B–G" title="PROMAX Brain, Image e Studio" description="Planeje a produção, guarde a memória criativa e gere imagens a partir do brief. Monte no Studio depois de aprovar. Imagens usam IA grátis; vídeo por IA fica desligado (sem créditos da Lovable)." />
    <div className="mb-4 flex flex-wrap gap-2 text-xs">{PHASES.map(([n, s]) => <span key={n} className="rounded-full border border-white/10 px-3 py-1 text-slate-300">{n} · <b className={s === "em uso" ? "text-white" : "text-slate-500"}>{s.toUpperCase()}</b></span>)}</div>
    <div className="mb-4 flex flex-wrap gap-2">{(["brief", "memoria", "imagem", "infra"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`min-h-11 rounded-xl border px-4 text-sm ${tab === t ? "border-white/40 bg-white/10 text-white" : "border-white/10 text-slate-400"}`}>{t === "brief" ? "Production Brief" : t === "memoria" ? "Memória criativa" : t === "imagem" ? "PROMAX Image" : "Motores e integração"}</button>)}</div>
    {!pid ? <Loader2 className="h-4 w-4 animate-spin" /> : tab === "brief" ? <Briefs pid={pid} /> : tab === "memoria" ? <Memory pid={pid} /> : tab === "imagem" ? <FactoryImage pid={pid} /> : <FactoryInfra pid={pid} />}
  </AppShell>;
}

function useProducts(pid: string) {
  return useQuery({ queryKey: ["factory-products", pid], queryFn: async () => { const { data, error } = await supabase.from("products").select("id, name, description").eq("project_id", pid).order("name").limit(200); if (error) throw error; return data; } });
}

function Briefs({ pid }: { pid: string }) {
  const qc = useQueryClient(); const products = useProducts(pid);
  const list = useQuery({ queryKey: ["briefs", pid], queryFn: async () => { const { data, error } = await supabase.from("production_briefs").select("id, title, product_id, fields, status, version, approved_at, updated_at").eq("project_id", pid).order("updated_at", { ascending: false }).limit(100); if (error) throw error; return data; } });
  const [sel, setSel] = useState<string | null>(null);
  const create = useMutation({ mutationFn: async (productId: string) => {
    const p = products.data?.find((x) => x.id === productId);
    const { data, error } = await supabase.from("production_briefs").insert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", title: p ? `Brief — ${p.name}` : "Novo brief", product_id: p?.id ?? null, fields: p ? prefillFromProduct(p) : {} }).select("id").single();
    if (error) throw error; return data.id;
  }, onSuccess: (id) => { qc.invalidateQueries({ queryKey: ["briefs", pid] }); setSel(id); } });
  const [newProd, setNewProd] = useState("");
  const current = list.data?.find((b) => b.id === sel);
  return <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
    <div className={card}>
      <label className="text-xs text-slate-400">Produto (opcional)</label>
      <select className={`${input} mt-1`} value={newProd} onChange={(e) => setNewProd(e.target.value)}><option value="">Sem produto</option>{products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <button disabled={create.isPending} onClick={() => create.mutate(newProd)} className="mt-2 min-h-11 w-full rounded-xl border border-white/20 text-sm text-white hover:bg-white/10">{create.isPending ? "Criando…" : "Novo Production Brief"}</button>
      {create.error && <p className="mt-2 text-xs text-red-200">Não foi possível criar.</p>}
      {products.data && !products.data.length && <p className="mt-2 text-xs text-slate-500">Sem produtos cadastrados. <Link to="/fabrica" className="underline">Fábrica de Produtos</Link></p>}
      <ul className="mt-4 space-y-1">{list.data?.map((b) => <li key={b.id}><button onClick={() => setSel(b.id)} className={`w-full rounded-lg px-2 py-2 text-left text-sm ${sel === b.id ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5"}`}>{b.title}<div className="text-[11px] text-slate-500">{b.status === "aprovado" ? "APROVADO" : "RASCUNHO"} · v{b.version}</div></button></li>)}</ul>
      {list.data && !list.data.length && <p className="mt-3 text-xs text-slate-500">Nenhum brief ainda.</p>}
      {list.error && <p className="mt-3 text-xs text-red-200">Não foi possível ler os briefs.</p>}
    </div>
    {current ? <BriefEditor key={current.id + current.version} pid={pid} brief={current} /> : <div className={`${card} text-sm text-slate-400`}>Escolha ou crie um brief. Campos com * são obrigatórios para aprovar.</div>}
  </div>;
}

function BriefEditor({ pid, brief }: { pid: string; brief: { id: string; title: string; fields: unknown; status: string; version: number; approved_at: string | null } }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(brief.title); const [fields, setFields] = useState<BriefFields>(sanitizeFields(brief.fields));
  const [dirty, setDirty] = useState(false); useEffect(() => setDirty(false), [brief.version]);
  const r = briefReadiness(fields);
  const save = useMutation({ mutationFn: async (status?: "aprovado") => {
    const patch: Record<string, unknown> = { title: title.slice(0, 120) || "Brief", fields: sanitizeFields(fields) };
    if (status && brief.status === "aprovado") { const { error } = await supabase.from("production_briefs").update(patch as never).eq("id", brief.id); if (error) throw error; const r2 = await supabase.from("production_briefs").update({ status } as never).eq("id", brief.id); if (r2.error) throw r2.error; return; }
    if (status) patch.status = status;
    const { error } = await supabase.from("production_briefs").update(patch as never).eq("id", brief.id); if (error) throw error;
  }, onSuccess: () => qc.invalidateQueries({ queryKey: ["briefs", pid] }) });
  const del = useMutation({ mutationFn: async () => { const { error } = await supabase.from("production_briefs").delete().eq("id", brief.id); if (error) throw error; }, onSuccess: () => qc.invalidateQueries({ queryKey: ["briefs", pid] }) });
  return <div className={card}>
    <div className="flex flex-wrap items-center gap-2"><input className={`${input} flex-1`} value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} />
      <span className="text-xs text-slate-400">{brief.status === "aprovado" ? `APROVADO em ${new Date(brief.approved_at!).toLocaleString("pt-BR")}` : "RASCUNHO"} · v{brief.version} · {r.filled}/{r.total} seções</span></div>
    <div className="mt-4 grid gap-3 md:grid-cols-2">{BRIEF_FIELDS.map(([k, label, req]) => <label key={k} className="block text-xs text-slate-400">{label}{req ? " *" : ""}
      <textarea className={`${input} mt-1 min-h-[64px]`} maxLength={4000} value={fields[k as BriefKey] ?? ""} onChange={(e) => { setFields({ ...fields, [k]: e.target.value }); setDirty(true); }} /></label>)}</div>
    {r.missing.length > 0 && <p className="mt-3 text-xs text-amber-200">Falta para aprovar: {r.missing.map((m) => m.label).join(", ")}.</p>}
    {r.risky.map((x, i) => <p key={i} className="mt-1 flex items-center gap-1 text-xs text-red-200"><AlertTriangle className="h-3 w-3" />Promessa sem prova em “{BRIEF_FIELDS.find((f) => f[0] === x.field)?.[1]}”: “{x.text}”. Reescreva sem garantir cura ou resultado.</p>)}
    <div className="mt-4 flex flex-wrap gap-2">
      <button disabled={save.isPending || !dirty} onClick={() => save.mutate(undefined)} className="min-h-11 rounded-xl border border-white/20 px-4 text-sm text-white disabled:opacity-40">Salvar</button>
      <button disabled={save.isPending || !r.canApprove || (brief.status === "aprovado" && !dirty)} onClick={() => save.mutate("aprovado")} className="flex min-h-11 items-center gap-1 rounded-xl border border-white/20 px-4 text-sm text-white disabled:opacity-40"><CheckCircle2 className="h-4 w-4" />Aprovar planejamento</button>
      <button disabled={del.isPending} onClick={() => { if (confirm("Apagar este brief?")) del.mutate(); }} className="min-h-11 rounded-xl px-3 text-sm text-slate-400 hover:text-red-200"><Trash2 className="h-4 w-4" /></button>
    </div>
    {save.error && <p className="mt-2 text-xs text-red-200">Não foi possível salvar.</p>}
    {brief.status === "aprovado" && !dirty && <StudioBridge pid={pid} briefId={brief.id} title={title} fields={fields} />}
    <p className="mt-3 text-[11px] text-slate-500">Qualquer mudança depois de aprovar volta o brief para rascunho e cria nova versão. A geração (fases C–E) ainda não existe.</p>
  </div>;
}

function Memory({ pid }: { pid: string }) {
  const qc = useQueryClient(); const products = useProducts(pid);
  const list = useQuery({ queryKey: ["factory-memory", pid], queryFn: async () => { const { data, error } = await supabase.from("factory_memory_items").select("id, kind, name, details, product_id, created_at").eq("project_id", pid).order("created_at", { ascending: false }).limit(300); if (error) throw error; return data; } });
  const [kind, setKind] = useState<string>("personagem"); const [name, setName] = useState(""); const [details, setDetails] = useState(""); const [prod, setProd] = useState("");
  const add = useMutation({ mutationFn: async () => { const { error } = await supabase.from("factory_memory_items").insert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", kind, name: name.trim().slice(0, 120), details: details.slice(0, 4000), product_id: prod || null }); if (error) throw error; }, onSuccess: () => { setName(""); setDetails(""); qc.invalidateQueries({ queryKey: ["factory-memory", pid] }); } });
  const del = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("factory_memory_items").delete().eq("id", id); if (error) throw error; }, onSuccess: () => qc.invalidateQueries({ queryKey: ["factory-memory", pid] }) });
  const label = Object.fromEntries(MEMORY_KINDS) as Record<string, string>;
  return <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
    <div className={card}>
      <select className={input} value={kind} onChange={(e) => setKind(e.target.value)}>{MEMORY_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <input className={`${input} mt-2`} placeholder="Nome" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      <textarea className={`${input} mt-2 min-h-[100px]`} placeholder="Aparência, figurino, luz, paleta, prompt…" maxLength={4000} value={details} onChange={(e) => setDetails(e.target.value)} />
      <select className={`${input} mt-2`} value={prod} onChange={(e) => setProd(e.target.value)}><option value="">Sem produto</option>{products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <button disabled={!name.trim() || add.isPending} onClick={() => add.mutate()} className="mt-2 min-h-11 w-full rounded-xl border border-white/20 text-sm text-white disabled:opacity-40">Salvar na memória</button>
      {add.error && <p className="mt-2 text-xs text-red-200">Não foi possível salvar.</p>}
      <p className="mt-3 text-[11px] text-slate-500">A memória ajuda a manter continuidade entre cenas, mas não garante consistência perfeita: depende do modelo usado.</p>
    </div>
    <div>{list.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}{list.error && <p className="text-sm text-red-200">Não foi possível ler a memória.</p>}
      {list.data && !list.data.length && <p className="text-sm text-slate-400">Memória vazia. Salve o primeiro personagem, cenário ou identidade visual.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">{list.data?.map((m) => <li key={m.id} className={card}><div className="flex items-start justify-between gap-2"><div><div className="text-[11px] uppercase text-slate-500">{label[m.kind]} · MANUAL</div><div className="font-semibold text-white">{m.name}</div></div><button aria-label="Apagar" onClick={() => del.mutate(m.id)} className="text-slate-500 hover:text-red-200"><Trash2 className="h-4 w-4" /></button></div>{m.details && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-300">{m.details}</p>}</li>)}</ul></div>
  </div>;
}

function StudioBridge({ pid, briefId, title, fields }: { pid: string; briefId: string; title: string; fields: BriefFields }) {
  const nav = useNavigate(); const [format, setFormat] = useState<StudioFormat>("reels"); const [warn, setWarn] = useState<string[]>([]);
  const go = useMutation({ mutationFn: async () => {
    const { data, error } = await supabase.from("factory_image_runs").select("created_at, brief_id, creator_assets(id, name, storage_path)").eq("project_id", pid).order("created_at", { ascending: true }).limit(60);
    if (error) throw error;
    const rows = (data as unknown as { brief_id: string | null; creator_assets: { id: string; name: string; storage_path: string | null } | null }[]).filter((r) => r.creator_assets?.storage_path);
    const own = rows.filter((r) => r.brief_id === briefId); const pick = own.length ? own : rows.slice(-10);
    const images = pick.map((r) => ({ id: r.creator_assets!.id, kind: "image" as const, name: r.creator_assets!.name, path: r.creator_assets!.storage_path!, duration: null }));
    const r = briefToTimeline(fields, images, format, () => crypto.randomUUID()); setWarn(r.warnings);
    const name = `${title} — ${STUDIO_FORMATS.find((f) => f[0] === format)?.[1]}`.slice(0, 120);
    const ins = await supabase.from("creator_projects").insert({ project_id: pid, kind: "video", name, aspect: r.aspect, format: r.aspect, status: "draft", timeline: r.timeline as unknown as Json }).select("id").single();
    if (ins.error) throw ins.error; return ins.data.id;
  }, onSuccess: (id) => nav({ to: "/creator", search: { projeto: id, modo: "video" } as never }) });
  return <div className="mt-4 rounded-xl border border-white/10 p-3">
    <div className="text-xs font-semibold text-white">PROMAX Studio · montar vídeo</div>
    <p className="mt-1 text-[11px] text-slate-500">Cria um projeto no editor com as imagens deste brief (ou as últimas geradas), o roteiro como legendas e a chamada para ação no final. Não usa IA nem créditos.</p>
    <div className="mt-2 flex flex-wrap gap-2"><select className={input + " max-w-xs"} value={format} onChange={(e) => setFormat(e.target.value as StudioFormat)}>{STUDIO_FORMATS.map(([k, l, a, s]) => <option key={k} value={k}>{l} · {a} · até {s}s</option>)}</select>
      <button disabled={go.isPending} onClick={() => go.mutate()} className="min-h-11 rounded-xl border border-white/20 px-4 text-sm text-white disabled:opacity-40">{go.isPending ? "Montando…" : "Montar no Studio"}</button></div>
    {warn.map((w) => <p key={w} className="mt-1 text-xs text-amber-200">{w}</p>)}
    {go.error && <p className="mt-1 text-xs text-red-200">Não foi possível criar o projeto.</p>}
  </div>;
}
