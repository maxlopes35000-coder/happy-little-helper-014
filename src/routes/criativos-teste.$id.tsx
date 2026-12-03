import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Download, Trash2 } from "lucide-react";
import { EditorFrame } from "@/components/producer/EditorFrame";
import { CreativeBlueprintsPanel } from "@/components/producer/ProducerQualityPanel";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { Blocks } from "@/services/offer-plan";
import { FORMATS, HOOKS, adCopies, adGatekeeper, hookAvailability, hookHeadline, offerAngles, scoreboard, type AdCopy, type Angle, type Format, type HookId, type Results } from "@/services/ad-creatives";

const TITLE = "Criativos de teste — NINJA PROMAX";
const DESC = "Crie criativos de teste por gancho a partir da oferta, confira no porteiro e compare os resultados reais.";
export const Route = createFileRoute("/criativos-teste/$id")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESC }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CreativesPage,
});
const card = "rounded-2xl border border-white/10 p-4";
const chip = (on: boolean) => `min-h-11 rounded-lg border px-3 text-left text-sm ${on ? "border-white bg-white/10 text-white" : "border-white/10 text-slate-300"}`;
type Row = { id: string; hook: HookId; format: Format; goal: string; angle: Angle; headline: string; copies: AdCopy[]; results: Results | null; results_source: string | null };

function drawCreative(canvas: HTMLCanvasElement, headline: string, offer: string, format: Format) {
  const [w, h] = FORMATS[format]; canvas.width = w; canvas.height = h; const c = canvas.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#050508"); g.addColorStop(1, "#1a1b22"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "#FF4D4D"; c.fillRect(80, h * 0.3 - 40, 120, 10);
  c.fillStyle = "#F5F5F7"; c.font = "700 92px 'Space Grotesk', Arial, sans-serif"; c.textBaseline = "top";
  const words = headline.split(" "), lines: string[] = []; let line = "";
  for (const wd of words) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > w - 160 && line) { lines.push(line); line = wd; } else line = t; } if (line) lines.push(line);
  lines.forEach((l, i) => c.fillText(l, 80, h * 0.3 + i * 108));
  c.fillStyle = "#A1A1AA"; c.font = "500 40px 'Space Grotesk', Arial, sans-serif"; c.fillText(offer.slice(0, 48), 80, h - 140);
}

function CreativesPage() {
  const { id } = Route.useParams();
  return <CreativesEditor id={id} />;
}

export function CreativesEditor({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ad-creatives", id], queryFn: async () => {
    const [p, c] = await Promise.all([supabase.from("offer_plans").select("id, project_id, name, blocks").eq("id", id).maybeSingle(), supabase.from("ad_test_creatives").select("id, hook, format, goal, angle, headline, copies, results, results_source").eq("plan_id", id).order("created_at")]);
    if (p.error || c.error) throw p.error || c.error; return { plan: p.data, rows: (c.data ?? []) as unknown as Row[] };
  } });
  const blocks = useMemo(() => (q.data?.plan?.blocks ?? {}) as Blocks, [q.data]);
  const [goal, setGoal] = useState<"venda" | "quiz" | "contato">("venda"); const [channel, setChannel] = useState("Meta feed");
  const [date, setDate] = useState(""); const [hooks, setHooks] = useState<HookId[]>([]); const [angles, setAngles] = useState<number[]>([]);
  const [formats, setFormats] = useState<Format[]>(["1:1"]); const [busy, setBusy] = useState(false);
  const avail = useMemo(() => hookAvailability(blocks, { date: date || undefined }), [blocks, date]);
  const allAngles = useMemo(() => offerAngles(blocks), [blocks]);
  const planned = useMemo(() => hooks.flatMap(h => angles.flatMap(ai => formats.map(f => { const a = allAngles[ai]!; const headline = hookHeadline(h, a, { offer: q.data?.plan?.name ?? "", mechanism: blocks.mecanismo?.data.nome || undefined, date: date || undefined }); const copies = adCopies(h, a, q.data?.plan?.name ?? "", goal); return { hook: h, angle: a, format: f, headline, copies, blocked: adGatekeeper([headline, ...copies.map(x => x.primary + " " + x.title)].join(" ")) }; }))), [hooks, angles, formats, allAngles, goal, date, q.data, blocks]);
  const steps = [!!goal, hooks.length > 0, angles.length > 0, formats.length > 0, true, planned.length > 0, false];
  const board = useMemo(() => scoreboard((q.data?.rows ?? []).map(r => ({ hook: r.hook, results: r.results }))), [q.data]);
  if (q.isLoading) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Carregando…</p></EditorFrame>;
  if (q.error) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Não foi possível carregar. Tente de novo.</p></EditorFrame>;
  if (!q.data?.plan) return <EditorFrame embedded={embedded}><p className="p-6 text-sm text-slate-400">Oferta não encontrada ou sem permissão. <Link to="/minhas-ofertas" className="underline">Ver ofertas</Link></p></EditorFrame>;
  const plan = q.data.plan;
  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void, max = 99) => set(arr.includes(v) ? arr.filter(x => x !== v) : arr.length >= max ? arr : [...arr, v]);
  const generate = async () => { const ok = planned.filter(p => !p.blocked.length); if (!ok.length) { toast.error("Nada a gerar: o porteiro bloqueou todos ou falta escolher."); return; } if (ok.length > 24) { toast.error("Máximo de 24 criativos por vez."); return; } setBusy(true);
    const { error } = await supabase.from("ad_test_creatives").insert(ok.map(p => ({ plan_id: plan.id, project_id: plan.project_id, workspace_id: "00000000-0000-0000-0000-000000000000", hook: p.hook, format: p.format, goal, angle: p.angle as unknown as Json, headline: p.headline, copies: p.copies as unknown as Json })));
    setBusy(false); if (error) { toast.error("Não foi possível salvar (confira sua permissão)."); return; } toast.success(`${ok.length} criativo(s) salvos.`); await qc.invalidateQueries({ queryKey: ["ad-creatives", id] }); };
  return <EditorFrame embedded={embedded}><div className="mx-auto max-w-6xl space-y-4 p-4">
    <Link to="/oferta/$id" params={{ id }} className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-400"><ArrowLeft className="h-4 w-4" />Voltar à oferta</Link>
    <h1 className="text-xl font-semibold text-white">A24 · Criativos de teste — {plan.name}</h1>
    <div className="flex gap-1" aria-label="Progresso">{steps.map((s, i) => <div key={i} className={`h-1.5 flex-1 rounded ${s ? "bg-white" : "bg-white/15"}`} />)}</div>
    <p className="text-xs text-slate-500">Textos montados só com as palavras da sua oferta (MOLDE). A plataforma nunca publica anúncio nem gasta dinheiro.</p>
    <CreativeBlueprintsPanel offerName={plan.name} blocks={blocks} />

    <section className={card}><h2 className="text-sm font-semibold text-white">1 · Objetivo e canal</h2><div className="mt-2 flex flex-wrap gap-2">
      {([["venda", "Vender direto"], ["quiz", "Levar ao quiz"], ["contato", "Captar contato"]] as const).map(([k, l]) => <button key={k} className={chip(goal === k)} onClick={() => setGoal(k)}>{l}</button>)}
      <select className="h-11 rounded-lg border border-white/10 bg-black px-2 text-sm" value={channel} onChange={e => setChannel(e.target.value)}>{["Meta feed", "Meta Stories/Reels", "TikTok", "YouTube Shorts"].map(c => <option key={c}>{c}</option>)}</select>
      <input className="h-11 rounded-lg border border-white/10 bg-black px-2 text-sm" placeholder="Data sazonal (opcional, ex.: Natal)" value={date} onChange={e => setDate(e.target.value)} /></div></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">2 · Tipo de gancho</h2><div className="mt-2 grid gap-2 sm:grid-cols-2">
      {avail.map(h => <button key={h.id} disabled={!!h.reason} className={`${chip(hooks.includes(h.id))} disabled:opacity-40`} onClick={() => toggle(hooks, h.id, setHooks)}><b>{h.label}</b><span className="block text-xs text-slate-400">{h.reason ?? h.example}</span></button>)}</div></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">3 · Público e ângulo (1 a 3)</h2>
      {allAngles.length === 0 ? <p className="mt-2 text-sm text-slate-400">A oferta ainda não tem dores, desejos ou objeções. Preencha na oferta primeiro.</p> :
      <div className="mt-2 grid gap-2">{allAngles.map((a, i) => <button key={i} className={chip(angles.includes(i))} onClick={() => toggle(angles, i, setAngles, 3)}>{a.text}<span className="block text-xs text-slate-500">{a.kind} · origem: {a.origin}</span></button>)}</div>}</section>

    <section className={card}><h2 className="text-sm font-semibold text-white">4 · Formato</h2><div className="mt-2 flex flex-wrap gap-2">{(Object.keys(FORMATS) as Format[]).map(f => <button key={f} className={chip(formats.includes(f))} onClick={() => toggle(formats, f, setFormats)}>{f} ({FORMATS[f].join("×")})</button>)}</div>
      <p className="mt-2 text-xs text-slate-500">Carrossel e roteiro de vídeo: planejado.</p></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">5 · Estilo visual</h2><p className="mt-2 text-sm text-slate-400">Fundo preto e prata com a frase do gancho escrita pelo sistema (nunca letra torta). Arte por IA de imagem: planejado.</p></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">6 · Quantidade</h2><p className="mt-2 text-sm text-slate-300">{hooks.length} gancho(s) × {angles.length} ângulo(s) × {formats.length} formato(s) = {planned.length} criativo(s). Não usa cota de IA.</p></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">7 · Revisão e porteiro de anúncios</h2>
      <ul className="mt-2 space-y-1 text-sm">{planned.map((p, i) => <li key={i} className={p.blocked.length ? "text-[#FF4D4D]" : "text-slate-300"}>{HOOKS.find(h => h.id === p.hook)!.label} · {p.format} · "{p.headline}"{p.blocked.length ? ` — BLOQUEADO: ${p.blocked.join(", ")}` : ""}</li>)}</ul>
      <button disabled={busy || !planned.length} className="mt-3 h-11 rounded-lg bg-white px-4 text-sm font-semibold text-black disabled:opacity-40" onClick={generate}>{busy ? "Gerando…" : "Gerar"}</button>
      <p className="mt-1 text-xs text-slate-500">O porteiro reduz risco de reprovação, mas não garante aprovação da plataforma.</p></section>

    <section className={card}><h2 className="text-sm font-semibold text-white">Placar — qual gancho funcionou</h2><p className="text-xs text-slate-500">Só conta resultado digitado por você (MANUAL) ou vindo de conexão (OBSERVADO).</p>
      {board.rows.length > 0 && <table className="mt-2 w-full text-sm"><thead><tr className="text-left text-slate-400"><th>Gancho</th><th>Impressões</th><th>Cliques</th><th>Taxa de clique</th><th>Vendas</th><th>Custo/venda</th></tr></thead><tbody>{board.rows.map(r => <tr key={r.hook} className={board.winner === r.hook ? "text-white" : "text-slate-300"}><td>{HOOKS.find(h => h.id === r.hook)!.label}{board.winner === r.hook ? " ★" : ""}</td><td>{r.impressions}</td><td>{r.clicks}</td><td>{r.ctrPct ?? "—"}%</td><td>{r.sales}</td><td>{r.cpaCents !== null ? `R$ ${(r.cpaCents / 100).toFixed(2)}` : "—"}</td></tr>)}</tbody></table>}
      <p className="mt-2 text-sm text-slate-300">{board.note}</p></section>

    <div className="grid gap-4 md:grid-cols-2">{q.data.rows.map(r => <CreativeCard key={r.id} row={r} offer={plan.name} onChange={() => qc.invalidateQueries({ queryKey: ["ad-creatives", id] })} />)}</div>
  </div></EditorFrame>;
}

function CreativeCard({ row, offer, onChange }: { row: Row; offer: string; onChange: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [res, setRes] = useState({ impressions: String(row.results?.impressions ?? ""), clicks: String(row.results?.clicks ?? ""), sales: String(row.results?.sales ?? ""), spend: row.results ? (row.results.spendCents / 100).toFixed(2) : "" });
  useEffect(() => { if (ref.current) drawCreative(ref.current, row.headline, offer, row.format); }, [row.headline, offer, row.format]);
  const download = () => ref.current?.toBlob(b => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `criativo-${row.hook}-${row.format.replace(":", "x")}.png`; a.click(); URL.revokeObjectURL(a.href); }, "image/png");
  const saveResults = async () => { const n = (v: string) => Math.max(0, Math.floor(Number(v.replace(",", ".")) || 0)); const results: Results = { impressions: n(res.impressions), clicks: n(res.clicks), sales: n(res.sales), spendCents: Math.round((Number(res.spend.replace(",", ".")) || 0) * 100) };
    if (results.clicks > results.impressions) { toast.error("Cliques não podem passar das impressões."); return; }
    const { error } = await supabase.from("ad_test_creatives").update({ results: results as unknown as Json }).eq("id", row.id); if (error) toast.error("Não foi possível salvar."); else { toast.success("Resultado salvo (MANUAL)."); onChange(); } };
  const remove = async () => { const { error } = await supabase.from("ad_test_creatives").delete().eq("id", row.id); if (error) toast.error("Não foi possível apagar."); else onChange(); };
  const inp = "h-11 w-full rounded-lg border border-white/10 bg-black px-2 text-sm";
  return <div className="space-y-2 rounded-2xl border border-white/10 p-3">
    <canvas ref={ref} className="w-full rounded-lg" aria-label={`Criativo: ${row.headline}`} />
    <p className="text-xs text-slate-400">{HOOKS.find(h => h.id === row.hook)?.label} · {row.format} · ângulo de {row.angle.origin}</p>
    {row.copies.map((c, i) => <details key={i} className="text-sm text-slate-300"><summary className="min-h-11 cursor-pointer py-2">Texto {i + 1}: {c.title}</summary><p className="whitespace-pre-wrap">{c.primary}</p><p className="text-xs text-slate-500">Descrição: {c.description} · Botão: {c.cta}</p><button className="mt-1 h-11 rounded-lg border border-white/15 px-3 text-xs" onClick={() => navigator.clipboard.writeText(`${c.primary}\n\n${c.title}\n${c.description}`).then(() => toast.success("Copiado."))}>Copiar texto</button></details>)}
    <div className="grid grid-cols-2 gap-2"><input className={inp} inputMode="numeric" placeholder="Impressões" value={res.impressions} onChange={e => setRes({ ...res, impressions: e.target.value })} /><input className={inp} inputMode="numeric" placeholder="Cliques" value={res.clicks} onChange={e => setRes({ ...res, clicks: e.target.value })} /><input className={inp} inputMode="numeric" placeholder="Vendas" value={res.sales} onChange={e => setRes({ ...res, sales: e.target.value })} /><input className={inp} inputMode="decimal" placeholder="Gasto (R$)" value={res.spend} onChange={e => setRes({ ...res, spend: e.target.value })} /></div>
    <div className="flex flex-wrap gap-2"><button className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-black" onClick={saveResults}>Salvar resultado</button><button className="inline-flex h-11 items-center gap-1 rounded-lg border border-white/15 px-3 text-sm" onClick={download}><Download className="h-4 w-4" />Baixar PNG</button><button aria-label="Apagar criativo" className="inline-flex h-11 items-center rounded-lg border border-white/15 px-3 text-sm" onClick={remove}><Trash2 className="h-4 w-4" /></button></div>
    {row.results_source && <p className="text-xs text-slate-500">Resultado: {row.results_source}</p>}
  </div>;
}
