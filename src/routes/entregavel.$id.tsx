import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Plus, Printer, RefreshCw, Save, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditorFrame } from "@/components/producer/EditorFrame";
import { DeliverableQualityBanner } from "@/components/producer/ProducerQualityPanel";
import { appendKitSuggestion, draftKitFromOffer, type KitSuggestionDoc } from "@/services/producer-workflow";
import type { Blocks } from "@/services/offer-plan";
import { supabase } from "@/integrations/supabase/client";
import { saveDeliverableKit, suggestDeliverableKit } from "@/lib/deliverable-kits.functions";
import { FIXED_PAGES, KitDocument, buildPages, buyerReview, emptyKit, type KitDoc, type KitPage } from "@/services/deliverable-kit";
import { KIT_PREVIEW_CSS, KIT_PRINT_CSS, KitPageView } from "@/components/kit/KitPageView";

/** Same Noto fonts as the Factory PDFs, so printed kits show every accent. */
const kitFontFaces = (o: string) => ["Regular:400:normal", "Bold:700:normal", "Italic:400:italic"].map((v) => { const [n, w, st] = v.split(":"); return `@font-face{font-family:'Noto Sans';src:url(${o}/fonts/pdf/NotoSans-${n}.ttf) format("truetype");font-weight:${w};font-style:${st}}`; }).join("");
const TITLE = "Entregável da oferta — NINJA PROMAX";
const DESC = "Monte o kit que o cliente recebe, com atividades conferidas por código e a Leitura Humana antes de vender.";
export const Route = createFileRoute("/entregavel/$id")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: KitEditor,
});
const inp = "h-11 w-full rounded-lg border border-white/10 bg-black px-2 text-sm";
const btn = "inline-flex h-11 items-center gap-1 rounded-lg border border-white/15 px-3 text-sm";
const seed = () => Math.floor(Math.random() * 1e9);
const flat = (v: unknown): string => typeof v === "string" ? v : Array.isArray(v) ? v.map(flat).join(" ") : v && typeof v === "object" ? Object.values(v).map(flat).join(" ") : "";

function KitEditor() {
  const { id } = Route.useParams();
  return <DeliverableEditor id={id} />;
}

export function DeliverableEditor({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const qc = useQueryClient(); const save = useServerFn(saveDeliverableKit);
  const suggest = useServerFn(suggestDeliverableKit);
  const [generating, setGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState<{ document: KitSuggestionDoc; provider: string } | null>(null);
  const q = useQuery({ queryKey: ["kit", id], queryFn: async () => {
    const [p, k] = await Promise.all([supabase.from("offer_plans").select("id, name, blocks").eq("id", id).maybeSingle(), supabase.from("deliverable_kits").select("document, version").eq("plan_id", id).maybeSingle()]);
    if (p.error || k.error) throw p.error || k.error; return { plan: p.data, kit: k.data };
  } });
  const [doc, setDoc] = useState<KitDoc | null>(null); const [busy, setBusy] = useState(false); const [promise, setPromise] = useState("");
  useEffect(() => { if (!q.data?.plan || doc) return; const parsed = q.data.kit ? KitDocument.safeParse(q.data.kit.document) : null; setDoc(parsed?.success ? parsed.data : embedded ? draftKitFromOffer(q.data.plan.name, q.data.plan.blocks as Blocks) : emptyKit(`Kit — ${q.data.plan.name}`)); setPromise(flat(q.data.plan.blocks).slice(0, 4000)); }, [q.data, doc, embedded]);
  const built = useMemo(() => doc ? buildPages(doc) : [], [doc]);
  const review = useMemo(() => doc ? buyerReview(doc, promise) : null, [doc, promise]);
  const printRef = useRef<HTMLDivElement>(null);
  if (q.isLoading || (q.data?.plan && !doc)) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Carregando kit…</p></EditorFrame>;
  if (q.error) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Não foi possível carregar. Tente de novo.</p></EditorFrame>;
  if (!q.data?.plan || !doc) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Oferta não encontrada ou sem permissão. <Link to="/minhas-ofertas" className="underline">Ver ofertas</Link></p></EditorFrame>;
  const set = (f: (d: KitDoc) => void) => setDoc(d => { const n = structuredClone(d ?? emptyKit("Meu kit")); f(n); return n; });
  const addPage = (pi: number, kind: KitPage["kind"]) => set(d => { const piece = d.pieces[pi]; if (!piece) return; const pages = piece.pages; pages.push(kind === "wordsearch" ? { kind, title: "Caça-palavras", words: ["palavra", "outra", "mais"], size: 12, seed: seed() } : kind === "maze" ? { kind, title: "Labirinto", size: 12, seed: seed() } : kind === "math" ? { kind, title: "Contas", op: "+", count: 12, max: 20, seed: seed() } : { kind, title: "Texto", body: "Escreva aqui." }); });
  const onSave = async () => { const v = KitDocument.safeParse(doc); if (!v.success) { toast.error("Algum campo está fora do formato (palavras de 3 a 14 letras, títulos curtos)."); return; } setBusy(true);
    const r = await save({ data: { planId: id, document: v.data, expectedVersion: q.data.kit?.version ?? 0 } }).catch(() => ({ status: "error" as const, message: "Falha de conexão." })); setBusy(false);
    if (r.status === "ok") { toast.success(`Kit salvo (versão ${r.version}).`); await qc.invalidateQueries({ queryKey: ["kit", id] }); } else toast.error(r.message); };
  const onPrint = () => { const w = window.open("", "_blank"); if (!w || !printRef.current) return; w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${doc.title.replace(/</g, "")}</title><style>${kitFontFaces(window.location.origin)}${KIT_PRINT_CSS.replace("font-family:'Space Grotesk',Arial,sans-serif", "font-family:'Noto Sans',Arial,sans-serif")}</style></head><body>${printRef.current.innerHTML}</body></html>`); w.document.close(); w.focus(); const go = () => w.print(); (w.document.fonts?.ready ?? Promise.resolve()).then(go, go); };
  const onSuggest = async () => {
    setGenerating(true);
    try {
      const result = await suggest({ data: { planId: id } });
      if (result.status === "ok") setSuggestion({ document: result.suggestion, provider: result.provider });
      else toast.error(result.message);
    } catch { toast.error("Não foi possível gerar agora. Seu kit foi preservado."); }
    finally { setGenerating(false); }
  };
  const acceptSuggestion = () => {
    if (!suggestion) return;
    try {
      setDoc(appendKitSuggestion(doc, suggestion.document, { provider: suggestion.provider, planId: id, pieceId: `ia-${Date.now().toString(36)}` }));
      setSuggestion(null); toast.success("Rascunho adicionado. Revise e salve o kit.");
    } catch { toast.error("Não foi possível adicionar: confira o limite de peças."); }
  };
  const okActs = built.filter(b => b.ok && b.page.kind !== "text");
  return <EditorFrame embedded={embedded}><div className="mx-auto max-w-6xl space-y-4 p-4">
    <Link to="/oferta/$id" params={{ id }} className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-400"><ArrowLeft className="h-4 w-4" />Voltar à oferta</Link>
    <h1 className="text-xl font-semibold text-white">A23 · Entregável — {q.data.plan.name}</h1>
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" className="min-h-11" disabled={generating || busy || !!suggestion || doc.pieces.length >= 12} onClick={onSuggest}><Sparkles />{generating ? "Gerando rascunho…" : "Sugerir conteúdo com IA grátis"}</Button>
      <span className="text-xs text-muted-foreground">Rascunho privado · não publicado</span>
    </div>
    {suggestion && <section aria-label="Sugestão de entregável" className="space-y-3 border-y border-border py-4">
      <h2 className="font-semibold text-foreground">{suggestion.document.title}</h2>
      <p className="text-xs text-muted-foreground">HIPÓTESE DA IA · Fonte: {suggestion.provider} · Oferta: {q.data.plan.name} · Revisão pendente</p>
      {suggestion.document.pages.map((p, i) => <div key={i}><h3 className="text-sm font-semibold text-foreground">{p.title}</h3><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{p.body}</p></div>)}
      <div className="flex flex-wrap gap-2"><Button onClick={acceptSuggestion}><Plus />Adicionar ao rascunho</Button><Button variant="outline" onClick={() => setSuggestion(null)}>Descartar sugestão</Button></div>
    </section>}
    <p className="text-sm text-slate-400">As atividades são montadas e conferidas por código (gabarito garantido). O texto fica como texto, nunca dentro de imagem.</p>
    <DeliverableQualityBanner doc={doc} promiseText={promise} />
    {review && <section className="rounded-2xl border border-white/10 p-4"><h2 className="text-sm font-semibold text-white">Contrato do kit (contagem real)</h2>
      <p className="mt-2 text-sm text-slate-300">{review.contract.pieces} peça(s) · {review.contract.activities} atividade(s) · {review.contract.totalPages} página(s) no total, com {FIXED_PAGES.length} fixas e gabaritos · {review.contract.failed} com falha</p>
      <h2 className="mt-4 text-sm font-semibold text-white">Leitura Humana — o comprador recebe o que foi prometido?</h2>
      <p className="text-xs text-slate-500">Mede conformidade, não prevê venda nem reembolso. Confere o texto abaixo (vem da oferta; cole aqui a página se quiser).</p>
      <textarea className="mt-2 h-24 w-full rounded-lg border border-white/10 bg-black p-2 text-sm" value={promise} onChange={e => setPromise(e.target.value)} />
      <ul className="mt-2 space-y-1 text-sm">{review.items.map((i, k) => <li key={k} className={i.level === "bloqueia" ? "text-[#FF4D4D]" : i.level === "atenção" ? "text-[#FF6600]" : "text-slate-300"}>{i.level === "bloqueia" ? "BLOQUEIA" : i.level === "atenção" ? "ATENÇÃO" : "OK"} — {i.text}</li>)}</ul>
    </section>}
    <section className="grid gap-2 rounded-2xl border border-white/10 p-4 sm:grid-cols-2">
      <input className={inp} value={doc.title} onChange={e => set(d => { d.title = e.target.value; })} placeholder="Nome do kit" />
      <input className={inp} value={doc.audience} onChange={e => set(d => { d.audience = e.target.value; })} placeholder="Público / faixa etária (ex.: 6 a 8 anos)" />
    </section>
    {doc.pieces.map((p, pi) => <section key={p.id} className="space-y-2 rounded-2xl border border-white/10 p-4">
      <div className="flex gap-2"><input className={inp} value={p.title} onChange={e => set(d => { const piece = d.pieces[pi]; if (piece) piece.title = e.target.value; })} /><button className={btn} aria-label="Remover peça" onClick={() => set(d => { d.pieces.splice(pi, 1); })}><Trash2 className="h-4 w-4" /></button></div>
      {p.pages.map((pg, gi) => <div key={gi} className="grid gap-2 rounded-lg border border-white/5 p-2 sm:grid-cols-[1fr_2fr_auto_auto]">
        <input className={inp} value={pg.title} onChange={e => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page) page.title = e.target.value; })} />
        {pg.kind === "wordsearch" ? <input className={inp} value={pg.words.join(", ")} onChange={e => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page?.kind === "wordsearch") page.words = e.target.value.split(",").map(x => x.trim()).filter(Boolean); })} placeholder="Palavras separadas por vírgula" />
          : pg.kind === "math" ? <div className="flex gap-2"><select className={inp} value={pg.op} onChange={e => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page?.kind === "math") page.op = e.target.value as typeof page.op; })}><option value="+">Somar</option><option value="-">Subtrair</option><option value="×">Multiplicar</option></select><input type="number" className={inp} value={pg.max} min={5} max={100} onChange={e => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page?.kind === "math") page.max = Number(e.target.value); })} aria-label="Maior número" /></div>
          : pg.kind === "text" ? <textarea className="min-h-11 w-full rounded-lg border border-white/10 bg-black p-2 text-sm" value={pg.body} onChange={e => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page?.kind === "text") page.body = e.target.value; })} />
          : <span className="self-center text-sm text-slate-400">Labirinto {pg.size}×{pg.size}, saída garantida</span>}
        {pg.kind !== "text" ? <button className={btn} onClick={() => set(d => { const page = d.pieces[pi]?.pages[gi]; if (page && page.kind !== "text") page.seed = seed(); })}><RefreshCw className="h-4 w-4" />Refazer página</button> : <span />}
        <button className={btn} aria-label="Remover página" onClick={() => set(d => { d.pieces[pi]?.pages.splice(gi, 1); })}><Trash2 className="h-4 w-4" /></button>
      </div>)}
      <div className="flex flex-wrap gap-2">{([["wordsearch", "Caça-palavras"], ["maze", "Labirinto"], ["math", "Contas"], ["text", "Texto / guia"]] as const).map(([k, l]) => <button key={k} className={btn} onClick={() => addPage(pi, k)}><Plus className="h-4 w-4" />{l}</button>)}</div>
    </section>)}
    <div className="flex flex-wrap gap-2">
      <button className={btn} onClick={() => set(d => { d.pieces.push({ id: `peca-${Date.now().toString(36)}`, title: "Nova peça", pages: [] }); })}><Plus className="h-4 w-4" />Adicionar peça</button>
      <button disabled={busy} className="inline-flex h-11 items-center gap-1 rounded-lg bg-white px-4 text-sm font-semibold text-black" onClick={onSave}><Save className="h-4 w-4" />{busy ? "Salvando…" : "Salvar kit"}</button>
      <button className={btn} onClick={onPrint} disabled={!built.length}><Printer className="h-4 w-4" />Imprimir / salvar PDF</button>
    </div>
    <section className="rounded-2xl border border-white/10 bg-white p-4 text-black"><p className="mb-2 text-xs text-neutral-500">Amostra do kit (como o comprador recebe)</p>
      <style>{KIT_PREVIEW_CSS}</style><div ref={printRef} className="kit-preview">
        <div className="kit-page"><h1>{doc.title}</h1><p>{doc.audience}</p></div>
        <div className="kit-page"><h2>Sumário</h2><ol>{built.filter(b => b.ok).map((b, i) => <li key={i}>{b.piece} — {b.page.title}</li>)}<li>Gabarito</li></ol></div>
        <div className="kit-page"><h2>Comece por aqui</h2><ol><li>Imprima as páginas (há versão pronta para A4).</li><li>Faça uma atividade por vez.</li><li>Confira as respostas no gabarito no final.</li></ol></div>
        {built.map((b, i) => b.ok ? <KitPageView key={i} b={b} /> : null)}
        {okActs.map((b, i) => <KitPageView key={`g${i}`} b={b} answers />)}
        <div className="kit-page"><h2>Licença de uso</h2><p>Texto-modelo para revisar: uso pessoal ou em sala de aula; proibida a revenda ou redistribuição.</p></div>
        <div className="kit-page"><h2>Obrigado!</h2><p>Bom proveito.</p></div>
      </div>
    </section>
  </div></EditorFrame>;
}
