import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, History, Loader2, RefreshCw, Save } from "lucide-react";
import { EditorFrame } from "@/components/producer/EditorFrame";
import { OfferQualityBanner } from "@/components/producer/ProducerQualityPanel";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables, TablesUpdate } from "@/integrations/supabase/types";
import { createPageFromOffer, extractAudienceLanguage, redoOfferBlock } from "../lib/offer-plans.functions";
import { BLOCK_IDS, BLOCK_LABEL, GUARANTEE_NOTICE, IDEA_STAGE, PROOF_SCRIPT, STATUSES, hasFakeClaim, type BlockId, type Blocks, type Seal } from "../services/offer-plan";
import { calculateOffer, formatCents, parseMoney, parsePercent, type CalcInput } from "../services/offer-calculator";

const TITLE = "Oferta — NINJA PROMAX";
const DESCRIPTION = "Avatar, mecanismo, prova, dores, preço, garantia, order bumps, upsell e calculadora de lucro da oferta.";
export const Route = createFileRoute("/oferta/$id")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: OfferPage,
});

const SEAL: Record<Seal, string> = { HIPOTESE_IA: "HIPÓTESE DA IA", MANUAL: "MANUAL", OBSERVADO: "OBSERVADO", VAZIO: "VAZIO — preencha" };
const FIELD_LABEL: Record<string, string> = { idade: "Faixa de idade", renda: "Perfil de renda (faixa)", ocupacao: "Ocupação", comportamento: "Comportamento", gatilho: "Gatilho de compra", dor: "Maior dor", desejo: "Maior desejo", objecao: "Objeção principal", canais: "Onde esse público está", nome: "Nome", explicacao: "Explicação (2 frases)", texto: "Texto", link: "Link de apoio (opcional)", justificativa: "Justificativa do preço", garantia_texto: "Texto da garantia", reembolso: "Como funciona o reembolso", descricao: "Descrição no checkout" };
/** Calculator inputs saved on the plan plus the ESTIMATED price range copied from the idea. */
type SavedCalc = Partial<CalcInput> & { suggestedMin?: number | null; suggestedMax?: number | null; suggestedFront?: number | null };
type Plan = { id: string; project_id: string; idea_id: string | null; name: string; status: string; blocks: Blocks; calc: SavedCalc | null; provider: string | null; version: number; updated_at: string };
type Snapshot = { blocks?: Blocks; calc?: SavedCalc | null; name?: string };
type VersionRow = Pick<Tables<"offer_plan_versions">, "id" | "version" | "author" | "note" | "created_at" | "snapshot">;
type BumpItem = { nome: string; descricao: string };
/** Form state of one block: fields differ per block, so values are read through the typed helpers below. */
type BlockForm = { [field: string]: unknown };
const str = (v: unknown) => (typeof v === "string" ? v : "");
const strItems = (v: unknown): string[] => (Array.isArray(v) ? v.map((x: unknown) => str(x)) : []);
const bumpItems = (v: unknown): BumpItem[] => (Array.isArray(v) ? v.map((x: unknown) => { const b = (x ?? {}) as Partial<BumpItem>; return { nome: str(b.nome), descricao: str(b.descricao) }; }) : []);
const W = "00000000-0000-0000-0000-000000000000";
const inp = "h-11 w-full rounded-lg border border-white/10 bg-black px-2 text-sm";

function OfferPage() {
  const { id } = Route.useParams();
  return <OfferEditor id={id} />;
}

export function OfferEditor({ id, embedded = false, pageOnly = false }: { id: string; embedded?: boolean; pageOnly?: boolean }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["offer-plan", id], queryFn: async () => {
    const [p, v] = await Promise.all([supabase.from("offer_plans").select("*").eq("id", id).maybeSingle(), supabase.from("offer_plan_versions").select("id, version, author, note, created_at, snapshot").eq("plan_id", id).order("version", { ascending: false }).limit(30)]);
    if (p.error || v.error) throw p.error || v.error; return { plan: p.data as unknown as Plan | null, versions: v.data ?? [] };
  } });
  const plan = q.data?.plan; const refresh = () => qc.invalidateQueries({ queryKey: ["offer-plan", id] });

  const save = async (patch: Partial<Plan>, note: string, undoable = true) => {
    if (!plan) return;
    const prev = { blocks: plan.blocks, calc: plan.calc, name: plan.name, status: plan.status };
    const version = plan.version + 1;
    const { error } = await supabase.from("offer_plans").update({ ...(patch as unknown as TablesUpdate<"offer_plans">), version, updated_at: new Date().toISOString() }).eq("id", plan.id);
    if (error) return void toast.error("Não foi possível salvar. Seu papel pode só permitir ver.");
    await supabase.from("offer_plan_versions").insert({ project_id: plan.project_id, workspace_id: W, plan_id: plan.id, version, snapshot: { ...prev, ...patch } as unknown as Json, author: "eu", note });
    refresh();
    if (undoable) toast("Salvo", { duration: 8000, action: { label: "Desfazer", onClick: () => void save(prev as Partial<Plan>, "Desfeito", false) } });
  };
  const setStatus = async (status: string) => {
    if (!plan) return; await save({ status }, `Status: ${status}`);
    const stage = IDEA_STAGE[status]; if (plan.idea_id && stage) await supabase.from("offer_ideas").update({ status: stage }).eq("id", plan.idea_id);
  };

  if (q.isLoading) return <EditorFrame embedded={embedded}><p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Carregando oferta…</p></EditorFrame>;
  if (q.error) return <EditorFrame embedded={embedded}><p className="text-sm text-red-200">Não foi possível ler a oferta. <button className="underline" onClick={() => q.refetch()}>Tentar de novo</button></p></EditorFrame>;
  if (!plan) return <EditorFrame embedded={embedded}><p className="text-sm text-slate-400">Oferta não encontrada ou sem permissão. <Link to="/minhas-ofertas" className="underline">Ver ofertas</Link></p></EditorFrame>;
  if (pageOnly) return <EditorFrame embedded={embedded}><PageMaker plan={plan} onRefresh={refresh} /></EditorFrame>;
  return (
    <EditorFrame embedded={embedded}>
      <div className="flex flex-wrap items-center justify-between gap-2"><Link to="/minhas-ofertas" className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-400"><ArrowLeft className="h-4 w-4" />Minhas ofertas</Link><Link to="/entregavel/$id" params={{ id }} className="inline-flex h-11 items-center rounded-lg border border-white/15 px-3 text-sm text-white">Entregável (A23)</Link><Link to="/criativos-teste/$id" params={{ id }} className="inline-flex h-11 items-center rounded-lg border border-white/15 px-3 text-sm text-white">Criativos (A24)</Link></div>
      <div className="mt-2 flex flex-wrap items-center gap-3"><NameEdit name={plan.name} onSave={(name) => save({ name }, "Nome")} />
        <select aria-label="Status" className="h-11 rounded-lg border border-white/10 bg-black px-2 text-sm" value={plan.status} onChange={(e) => void setStatus(e.target.value)}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <span className="text-xs text-slate-500">v{plan.version}{plan.provider ? ` · montada por ${plan.provider}` : ""}</span></div>
      <div className="mt-3 flex flex-wrap gap-1 text-xs"><a href="#blocos" className="scroll-mt-24 rounded-lg border border-white/20 px-3 py-2 text-white">Montar oferta</a><Link to="/entregavel/$id" params={{ id }} className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-white/25">Entregável</Link><Link to="/criativos-teste/$id" params={{ id }} className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-white/25">Criativos</Link><a href="#pagina" className="scroll-mt-24 rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-white/25">Página de vendas</a><Link to="/fila-publicacao" className="rounded-lg border border-white/10 px-3 py-2 text-slate-300 hover:border-white/25">Publicar (grátis)</Link></div>
      <OfferQualityBanner blocks={plan.blocks} />
      <div id="blocos" className="mt-5 grid scroll-mt-24 gap-4 lg:grid-cols-2">
        {BLOCK_IDS.map((b) => <BlockCard key={b} id={b} plan={plan} onSave={(data) => save({ blocks: { ...plan.blocks, [b]: { seal: "MANUAL", data } } as Blocks }, BLOCK_LABEL[b])} onRefresh={refresh} />)}
        <Language plan={plan} onRefresh={refresh} />
        <Calculator plan={plan} onSave={(calc) => save({ calc }, "Calculadora")} />
        <PageMaker plan={plan} onRefresh={refresh} />
        <Versions versions={q.data?.versions ?? []} onRestore={(snap) => save({ ...(snap.blocks !== undefined ? { blocks: snap.blocks } : {}), ...(snap.calc !== undefined ? { calc: snap.calc } : {}), name: snap.name ?? plan.name }, "Restaurada")} />
      </div>
    </EditorFrame>
  );
}

function NameEdit({ name, onSave }: { name: string; onSave: (n: string) => void }) {
  const [v, setV] = useState(name); useEffect(() => setV(name), [name]);
  return <input aria-label="Nome da oferta" className="h-11 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 text-2xl font-semibold text-white focus:border-white/20" value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v.trim().length >= 2 && v !== name && onSave(v.trim())} />;
}

function BlockCard({ id, plan, onSave, onRefresh }: { id: BlockId; plan: Plan; onSave: (d: BlockForm) => void; onRefresh: () => void }) {
  const block = (plan.blocks as unknown as Record<BlockId, { seal: Seal; data: BlockForm } | undefined>)[id];
  const [d, setD] = useState<BlockForm>(block?.data ?? {}); useEffect(() => setD(block?.data ?? {}), [block]);
  const redo = useServerFn(redoOfferBlock);
  const m = useMutation({ mutationFn: () => redo({ data: { planId: plan.id, block: id } }), onSuccess: (r) => { if (r.status !== "ok") toast.error(r.message); else { toast.success(`Bloco refeito (${r.provider}). Os outros não mudaram.`); onRefresh(); } } });
  const dirty = JSON.stringify(d) !== JSON.stringify(block?.data ?? {});
  const fake = JSON.stringify(d).match(/"([^"]*)"/g)?.some((x) => hasFakeClaim(x));
  const text = (k: string, area = false) => <label key={k} className="block text-xs text-slate-400">{FIELD_LABEL[k] ?? k}{area ? <textarea className="mt-1 w-full rounded-lg border border-white/10 bg-black p-2 text-sm text-white" rows={2} value={str(d[k])} onChange={(e) => setD({ ...d, [k]: e.target.value })} /> : <input className={`${inp} mt-1 text-white`} value={str(d[k])} onChange={(e) => setD({ ...d, [k]: e.target.value })} />}</label>;
  const list = (max: number, ph: string) => <div className="space-y-1">{[...strItems(d["itens"]), ""].slice(0, max).map((v: string, i: number) => <input key={i} placeholder={ph} className={`${inp} text-white`} value={v} onChange={(e) => { const it = [...strItems(d["itens"])]; it[i] = e.target.value; setD({ ...d, itens: it.filter((x: string, j: number) => x || j < it.length - 1) }); }} />)}</div>;
  let body: React.ReactNode;
  if (id === "avatar") body = <div className="grid gap-2 sm:grid-cols-2">{["idade", "renda", "ocupacao", "canais"].map((k) => text(k))}{["comportamento", "gatilho", "dor", "desejo", "objecao"].map((k) => text(k, true))}<p className="text-[11px] text-slate-500 sm:col-span-2">Sem dado sensível (saúde, religião, orientação sexual, etnia) — plataformas de anúncio restringem [CONFIRMAR nas políticas].</p></div>;
  else if (id === "mecanismo") body = <>{text("nome")}{text("explicacao", true)}<p className="text-[11px] text-slate-500">Tem de descrever o produto de verdade. Proibido "método científico", "segredo" ou pesquisa que não existe.</p></>;
  else if (id === "crenca") body = <>{text("texto", true)}{text("link")}</>;
  else if (id === "prova") body = <><p className="text-xs text-slate-400">Espaço de prova: só o que EXISTE (prints reais, depoimentos reais, números reais, demonstração, garantia). Sem prova real, use demonstração + garantia e nenhum depoimento.</p>{list(8, "Ex.: páginas de amostra do kit")}<p className="mt-2 rounded-lg border border-white/10 p-2 text-[11px] text-slate-400">{PROOF_SCRIPT}</p></>;
  else if (id === "dores") body = <>{list(7, "Dor (a mais forte primeiro)")}<p className="text-[11px] text-slate-500">De 3 a 7, em ordem de força.</p></>;
  else if (id === "preco") body = <>{text("justificativa", true)}<label className="block text-xs text-slate-400">Garantia<select className={`${inp} mt-1`} value={typeof d["garantia_dias"] === "number" ? d["garantia_dias"] : 7} onChange={(e) => setD({ ...d, garantia_dias: Number(e.target.value) })}>{[0, 7, 15, 30].map((n) => <option key={n} value={n}>{n ? `${n} dias` : "Nenhuma (página não mostra selo)"}</option>)}</select></label>{text("garantia_texto", true)}{text("reembolso", true)}<p className="text-[11px] text-amber-300">{GUARANTEE_NOTICE}</p><p className="text-[11px] text-slate-500">O preço em reais fica na calculadora (MANUAL).</p></>;
  else if (id === "bumps") body = <div className="space-y-2">{bumpItems(d["itens"]).map((b, i: number) => <div key={i} className="rounded-lg border border-white/10 p-2"><input placeholder="Nome" className={`${inp} text-white`} value={b.nome} onChange={(e) => { const it = bumpItems(d["itens"]); it[i] = { ...b, nome: e.target.value }; setD({ ...d, itens: it }); }} /><textarea placeholder="Descrição no checkout" className="mt-1 w-full rounded-lg border border-white/10 bg-black p-2 text-sm text-white" value={b.descricao} onChange={(e) => { const it = bumpItems(d["itens"]); it[i] = { ...b, descricao: e.target.value }; setD({ ...d, itens: it }); }} /><button className="min-h-11 text-xs text-slate-500" onClick={() => setD({ ...d, itens: bumpItems(d["itens"]).filter((_, j) => j !== i) })}>Remover</button></div>)}{bumpItems(d["itens"]).length < 3 && <button className="min-h-11 rounded-lg border border-dashed border-white/20 px-3 text-sm" onClick={() => setD({ ...d, itens: [...bumpItems(d["itens"]), { nome: "", descricao: "" }] })}>+ Adicionar order bump</button>}<p className="text-[11px] text-slate-500">O que é isso? Order bump é a oferta pequena na hora de pagar. Preço e % que levam ficam na calculadora.</p></div>;
  else body = <>{text("nome")}{text("descricao", true)}<p className="text-[11px] text-slate-500">O que é isso? Upsell aparece logo depois da compra. No máximo 1.</p></>;
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
    <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="mr-auto text-sm font-semibold text-white">{BLOCK_LABEL[id]}</h2><span className={`rounded border px-1.5 text-[10px] ${block?.seal === "MANUAL" ? "border-white/30 text-white" : "border-amber-400/40 text-amber-200"}`}>{SEAL[block?.seal ?? "VAZIO"]}</span>
      {id !== "prova" && <button title="Refazer só este bloco" className="h-11 rounded-lg border border-white/10 px-2 text-xs" disabled={m.isPending} onClick={() => m.mutate()}>{m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><RefreshCw className="mr-1 inline h-3 w-3" />Refazer só este</>}</button>}</div>
    <div className="space-y-2">{body}</div>
    {fake && <p className="mt-2 text-xs text-red-300">Tem depoimento, número de vendas ou escassez que não existe? Isso não pode entrar.</p>}
    {dirty && <button disabled={fake} className="mt-3 h-11 w-full rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-40" onClick={() => onSave(d)}><Save className="mr-1 inline h-4 w-4" />Salvar (vira MANUAL)</button>}
  </section>;
}

function Language({ plan, onRefresh }: { plan: Plan; onRefresh: () => void }) {
  const [text, setText] = useState(""); const [origin, setOrigin] = useState(""); const ex = useServerFn(extractAudienceLanguage);
  const m = useMutation({ mutationFn: () => ex({ data: { planId: plan.id, text, origin: origin || undefined } }), onSuccess: (r) => { if (r.status !== "ok") toast.error(r.message); else { toast.success(`${r.added ?? 0} frases novas com origem.`); setText(""); onRefresh(); } } });
  const items = plan.blocks.linguagem?.data.itens ?? [];
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4 lg:col-span-2"><h2 className="text-sm font-semibold text-white">Linguagem do público</h2>
    <p className="mt-1 text-[11px] text-slate-500">Cole comentários, perguntas ou avaliações que você viu. A IA só guarda frases que estão no texto, com a origem. Nada é raspado de site.</p>
    <textarea className="mt-2 w-full rounded-lg border border-white/10 bg-black p-2 text-sm" rows={3} placeholder="Cole aqui (mínimo 20 caracteres)" value={text} onChange={(e) => setText(e.target.value)} />
    <div className="mt-2 flex flex-wrap gap-2"><input className={`${inp} flex-1`} placeholder="Origem (link ou onde viu) — opcional" value={origin} onChange={(e) => setOrigin(e.target.value)} /><button disabled={text.length < 20 || m.isPending} className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-black disabled:opacity-40" onClick={() => m.mutate()}>{m.isPending ? "Lendo…" : "Extrair frases"}</button></div>
    {!items.length ? <p className="mt-3 text-xs text-slate-500">Nenhuma frase ainda.</p> : <ul className="mt-3 flex flex-wrap gap-2">{items.map((i, k) => <li key={k} className="rounded-full border border-white/10 px-3 py-1 text-xs" title={`${i.origem} · ${i.data}`}><span className="text-slate-500">{i.tipo}:</span> “{i.frase}”</li>)}</ul>}
  </section>;
}

function Calculator({ plan, onSave }: { plan: Plan; onSave: (c: SavedCalc) => void }) {
  const c: SavedCalc = plan.calc ?? {}; const toT = (v: number | null | undefined, pct = false) => v == null ? "" : pct ? String(v / 100).replace(".", ",") : (v / 100).toFixed(2).replace(".", ",");
  const bumps = plan.blocks.bumps; const bumpNames: string[] = useMemo(() => (bumps?.data.itens ?? []).map((b) => b.nome), [bumps]); const upName = plan.blocks.upsell?.data.nome;
  const [f, setF] = useState(() => ({ front: toT(c.frontCents), fee: toT(c.feePercentBp, true), fixed: toT(c.feeFixedCents), cpa: toT(c.cpaCents), bumps: bumpNames.map((_, i) => ({ p: toT(c.bumps?.[i]?.priceCents), r: toT(c.bumps?.[i]?.rateBp, true) })), up: { p: toT(c.upsell?.priceCents), r: toT(c.upsell?.rateBp, true) } }));
  const input: CalcInput = useMemo(() => ({ frontCents: parseMoney(f.front), feePercentBp: parsePercent(f.fee), feeFixedCents: parseMoney(f.fixed), cpaCents: parseMoney(f.cpa), bumps: bumpNames.map((n, i) => ({ name: n, priceCents: parseMoney(f.bumps[i]?.p ?? ""), rateBp: parsePercent(f.bumps[i]?.r ?? "") })), upsell: upName ? { name: upName, priceCents: parseMoney(f.up.p), rateBp: parsePercent(f.up.r) } : null }), [f, bumpNames, upName]);
  const r = calculateOffer(input);
  const field = (label: string, v: string, set: (s: string) => void, tag: string, ph = "") => <label className="block text-xs text-slate-400">{label} <span className="text-[10px] text-slate-500">{tag}</span><input inputMode="decimal" placeholder={ph} className={`${inp} mt-1 text-white`} value={v} onChange={(e) => set(e.target.value)} /></label>;
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4 lg:col-span-2"><h2 className="text-sm font-semibold text-white">Calculadora de funil (onde mora o lucro)</h2>
    <div className="mt-3 grid gap-3 sm:grid-cols-4">
      {field("Preço do front-end (R$)", f.front, (s) => setF({ ...f, front: s }), "MANUAL", c.suggestedMin ? `sugerido ${toT(c.suggestedMin)}–${toT(c.suggestedMax)} (ESTIMADO)` : "")}
      {field("Taxa do checkout (%)", f.fee, (s) => setF({ ...f, fee: s }), "MANUAL", "o que seu checkout cobra")}
      {field("Taxa fixa por venda (R$)", f.fixed, (s) => setF({ ...f, fixed: s }), "MANUAL")}
      {field("CPA alvo (R$)", f.cpa, (s) => setF({ ...f, cpa: s }), "ESTIMADO")}
      {bumpNames.map((n, i) => <div key={i} className="grid grid-cols-2 gap-2 sm:col-span-2">{field(`Bump: ${n || i + 1} (R$)`, f.bumps[i]?.p ?? "", (s) => { const b = [...f.bumps]; b[i] = { ...(b[i] ?? { p: "", r: "" }), p: s }; setF({ ...f, bumps: b }); }, "MANUAL")}{field("% que levam", f.bumps[i]?.r ?? "", (s) => { const b = [...f.bumps]; b[i] = { ...(b[i] ?? { p: "", r: "" }), r: s }; setF({ ...f, bumps: b }); }, "ESTIMADO")}</div>)}
      {upName && <div className="grid grid-cols-2 gap-2 sm:col-span-2">{field(`Upsell: ${upName} (R$)`, f.up.p, (s) => setF({ ...f, up: { ...f.up, p: s } }), "MANUAL")}{field("% que levam", f.up.r, (s) => setF({ ...f, up: { ...f.up, r: s } }), "ESTIMADO")}</div>}
    </div>
    {!r.ok ? <p className="mt-3 text-sm text-amber-300">Preencha: {r.missing.join(", ")}.</p> : <>
      <dl className="mt-4 grid gap-2 sm:grid-cols-5">{[["Ticket médio", formatCents(r.ticketCents)], ["Líquido por venda", r.netCents != null ? formatCents(r.netCents) : "preencha taxas"], ["Lucro por venda", r.profitCents != null ? formatCents(r.profitCents) : "preencha CPA"], ["CPA de equilíbrio", r.breakEvenCpaCents != null ? formatCents(r.breakEvenCpaCents) : "—"], ["ROAS mínimo", r.minRoas != null ? r.minRoas.toFixed(2).replace(".", ",") : "—"]].map(([k, v]) => <div key={k} className="rounded-lg border border-white/10 p-2"><dt className="text-[11px] text-slate-400">{k} <span className="text-[9px]">ESTIMADO</span></dt><dd className="font-semibold text-white">{v}</dd></div>)}</dl>
      {r.warnings.map((w) => <p key={w} className="mt-2 text-xs text-amber-300">⚠ {w}</p>)}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">{r.simulations.map((s) => <div key={s.label} className="rounded-lg border border-dashed border-white/10 p-2 text-xs"><div className="text-[10px] text-slate-500">{s.label}</div>Ticket {formatCents(s.ticketCents)} · Lucro {s.profitCents != null ? formatCents(s.profitCents) : "—"}</div>)}</div>
      <p className="mt-2 text-[11px] text-slate-500">Avisos são regra prática, não dado de mercado. Taxas OBSERVADAS entram quando houver vendas reais (A22, planejado).</p></>}
    <button className="mt-3 h-11 w-full rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-40" disabled={!r.ok && r.missing[0]?.startsWith("valores")} onClick={() => onSave({ ...c, ...input })}><Save className="mr-1 inline h-4 w-4" />Salvar calculadora</button>
  </section>;
}

function Versions({ versions, onRestore }: { versions: VersionRow[]; onRestore: (s: Snapshot) => void }) {
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4 lg:col-span-2"><h2 className="text-sm font-semibold text-white"><History className="mr-1 inline h-4 w-4" />Versões</h2>
    {!versions.length ? <p className="mt-2 text-xs text-slate-500">Sem versões.</p> : <ul className="mt-2 divide-y divide-white/5">{versions.map((v) => <li key={v.id} className="flex flex-wrap items-center gap-2 py-2 text-xs"><span className="text-white">v{v.version}</span><span className="text-slate-400">{v.author === "ia" ? "IA" : v.author === "chat" ? "Chat" : "Você"} · {v.note ?? ""}</span><span className="mr-auto text-slate-500">{new Date(v.created_at).toLocaleString("pt-BR", { timeZone: "UTC" })} UTC</span><button className="min-h-11 rounded-lg border border-white/10 px-3" onClick={() => onRestore((v.snapshot ?? {}) as unknown as Snapshot)}>Restaurar esta versão</button></li>)}</ul>}
    <p className="mt-2 text-[11px] text-slate-500">Comparar lado a lado e ficha em PDF: planejado.</p></section>;
}

function PageMaker({ plan, onRefresh }: { plan: Plan; onRefresh: () => void }) {
  const mk = useServerFn(createPageFromOffer); const [checkout, setCheckout] = useState(""); const [contact, setContact] = useState("");
  const [res, setRes] = useState<{ missing: string[]; block: string[] } | null>(null);
  const pageId = (plan.blocks as { pagina?: { id?: string } }).pagina?.id;
  const m = useMutation({ mutationFn: () => mk({ data: { planId: plan.id, checkoutUrl: checkout || undefined, contact: contact || undefined, requestId: `${plan.id}:${Date.now()}` } }), onSuccess: (r) => { if (r.status !== "ok") return void toast.error(r.message); setRes(r); toast.success("Página salva como rascunho privado."); onRefresh(); } });
  return <section id="pagina" className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[.02] p-4 lg:col-span-2"><h2 className="text-sm font-semibold text-white">A21 · Gerar página de vendas desta oferta</h2>
    <p className="mt-1 text-[11px] text-slate-500">Usa só o que está na oferta: headline do mecanismo + desejo, dores, crença, prova real, garantia (só se definida) e perguntas frequentes. Dado ausente fica fora. Nada é publicado aqui: publicar passa pelo Porteiro, que bloqueia promessa proibida, marca, escassez falsa, depoimento sem prova e falta de checkout/contato.</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2"><input className={inp} placeholder="Link HTTPS do checkout (Hotmart, Kiwify…)" value={checkout} onChange={(e) => setCheckout(e.target.value)} /><input className={inp} placeholder="Contato público do rodapé (e-mail)" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
    <div className="mt-3 flex flex-wrap gap-2"><button disabled={m.isPending} className="h-11 rounded-lg bg-white px-4 text-sm font-semibold text-black" onClick={() => m.mutate()}>{m.isPending ? "Gerando…" : pageId ? "Atualizar página" : "Gerar página"}</button>
      {pageId && <a className="inline-flex h-11 items-center rounded-lg border border-white/15 px-4 text-sm" href={`/previa-pagina/${pageId}`} target="_blank" rel="noreferrer">Abrir prévia privada</a>}</div>
    {res && <div className="mt-3 space-y-1 text-xs">{res.missing.map((x) => <p key={x} className="text-amber-300">Falta: {x}</p>)}{res.block.length ? res.block.map((x) => <p key={x} className="text-red-300">Porteiro bloqueia: {x}</p>) : <p className="text-slate-200">Porteiro: nada bloqueia. Para publicar, peça no chat “publique a página {pageId}”.</p>}</div>}
  </section>;
}
