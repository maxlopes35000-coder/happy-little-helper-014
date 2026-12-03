import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Rocket, ShieldCheck, Sparkles } from "lucide-react";
import { approveBuildForSale, createSalesProduct, draftOffer, reviewLaunch, sendLaunchToCampaign } from "@/lib/product-factory.functions";
import { factoryErrorMessage, useLaunch, useSaveBuild, useSaveOffer, type BuildRow } from "@/lib/product-factory-data";
import { checkOfferClaims, normalizeOffer, type LaunchCheck, type Offer } from "@/services/product-launch";
import type { ProductDoc } from "@/services/product-doc";
import { Field, Ok, Panel, btn, btnPrimary, input } from "./factory-ui";
import { fromCents, money, toCents, toNum } from "./factory-format";

export function FactoryLaunch({ projectId, b, doc }: { projectId: string; b: BuildRow; doc: ProductDoc }) {
  const qc = useQueryClient();
  const launch = useLaunch(b.id);
  const saveBuild = useSaveBuild(projectId);
  const saveOffer = useSaveOffer(projectId);
  const draftFn = useServerFn(draftOffer);
  const reviewFn = useServerFn(reviewLaunch);
  const salesFn = useServerFn(createSalesProduct);
  const approveFn = useServerFn(approveBuildForSale);
  const campaignFn = useServerFn(sendLaunchToCampaign);
  const [price, setPrice] = useState({ price: fromCents(b.planned_price_cents), cost: fromCents(b.unit_cost_cents), fee: b.payment_fee_pct?.toString() ?? "", tax: b.tax_pct?.toString() ?? "", currency: b.currency });
  const [offer, setOffer] = useState<Offer | null>(null);
  const [checks, setChecks] = useState<{ checks: LaunchCheck[]; marginCents: number | null } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const current = offer ?? normalizeOffer(launch.data?.offer);
  const issues = checkOfferClaims(current, doc);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["product-factory", projectId] }); qc.invalidateQueries({ queryKey: ["product-factory-launch", b.id] }); };

  async function call<T extends { status: string; message?: string }>(label: string, fn: () => Promise<T>, ok?: (r: T) => void) {
    setBusy(label);
    try { const r = await fn(); if (r.status !== "ok") toast.error(r.message ?? "Falhou."); else { ok?.(r); refresh(); } } catch { toast.error("Falhou. Tente de novo."); } finally { setBusy(null); }
  }

  return (
    <Panel title="Lançamento (nada é publicado ou cobrado sem sua aprovação)">
      <div className="grid gap-3 sm:grid-cols-5">
        <Field label="Preço"><input className={input} value={price.price} onChange={(e) => setPrice({ ...price, price: e.target.value })} /></Field>
        <Field label="Moeda"><input className={input} value={price.currency} onChange={(e) => setPrice({ ...price, currency: e.target.value.toUpperCase().slice(0, 3) })} /></Field>
        <Field label="Custo por venda"><input className={input} value={price.cost} onChange={(e) => setPrice({ ...price, cost: e.target.value })} /></Field>
        <Field label="Taxa pagamento %"><input className={input} value={price.fee} onChange={(e) => setPrice({ ...price, fee: e.target.value })} /></Field>
        <Field label="Impostos %"><input className={input} value={price.tax} onChange={(e) => setPrice({ ...price, tax: e.target.value })} /></Field>
      </div>
      <button className={`${btn} mt-2`} disabled={saveBuild.isPending || b.status === "publicado"} onClick={() => saveBuild.mutate({ id: b.id, planned_price_cents: toCents(price.price), unit_cost_cents: toCents(price.cost), payment_fee_pct: toNum(price.fee), tax_pct: toNum(price.tax), currency: price.currency || "BRL" }, { onSuccess: () => toast.success("Preço salvo."), onError: (e) => toast.error(factoryErrorMessage(e)) })}>Salvar preço</button>

      <div className="mt-5 border-t border-white/5 pt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Oferta e materiais</h3>
          <div className="flex gap-2">
            <Link to="/inteligencia-criativa" className={btn}>Inteligência Criativa &amp; Página</Link>
            <button className={btn} disabled={Boolean(busy)} onClick={() => call("draft", () => draftFn({ data: { buildId: b.id } }), (r) => { setOffer(null); if ("issues" in r && Array.isArray(r.issues) && r.issues.length) toast.warning(`${r.issues.length} frase(s) da oferta precisam de ajuste.`); })}><Sparkles className="h-4 w-4" /> {busy === "draft" ? "Montando…" : current.name ? "Refazer oferta com IA" : "Montar oferta com IA"}</button>
            {offer ? <button className={btnPrimary} disabled={saveOffer.isPending} onClick={() => saveOffer.mutate({ buildId: b.id, offer }, { onSuccess: () => { setOffer(null); toast.success("Oferta salva."); }, onError: (e) => toast.error(factoryErrorMessage(e)) })}>Salvar oferta</button> : null}
          </div>
        </div>
        {current.name || offer ? (
          <div className="space-y-2">
            <Field label="Nome"><input className={input} value={current.name} maxLength={120} onChange={(e) => setOffer({ ...current, name: e.target.value })} /></Field>
            <Field label="Proposta de valor"><textarea className={`${input} min-h-16`} value={current.valueProp} maxLength={600} onChange={(e) => setOffer({ ...current, valueProp: e.target.value })} /></Field>
            <Field label="Descrição"><textarea className={`${input} min-h-20`} value={current.description} maxLength={4000} onChange={(e) => setOffer({ ...current, description: e.target.value })} /></Field>
            <div className="text-xs text-slate-400">Benefícios (cada um aponta o capítulo que entrega):
              <ul className="mt-1 space-y-1">{current.benefits.map((x, i) => <li key={i} className="text-slate-300">• {x.text} <span className="text-slate-500">— cap. {x.chapter ?? "?"}</span></li>)}</ul>
            </div>
            <Field label="Página de vendas"><textarea className={`${input} min-h-40 font-mono text-xs`} value={current.salesPage} maxLength={20000} onChange={(e) => setOffer({ ...current, salesPage: e.target.value })} /></Field>
            <details className="text-xs text-slate-400"><summary className="cursor-pointer">Anúncios, vídeos, e-mails, FAQ e kit de afiliados</summary>
              <div className="mt-2 space-y-2">
                <Field label="Anúncios (um por linha)"><textarea className={`${input} min-h-20`} value={current.adTexts.join("\n")} onChange={(e) => setOffer({ ...current, adTexts: e.target.value.split("\n").filter((x) => x.trim()) })} /></Field>
                {current.videoScripts.map((v, i) => <Field key={i} label={`Roteiro de vídeo ${i + 1}`}><textarea className={`${input} min-h-20`} value={v} onChange={(e) => setOffer({ ...current, videoScripts: current.videoScripts.map((x, j) => (j === i ? e.target.value : x)) })} /></Field>)}
                {current.emails.map((m, i) => <div key={i} className="rounded border border-white/5 p-2"><p className="text-slate-200">{m.subject}</p><p className="whitespace-pre-wrap">{m.body}</p></div>)}
                {current.faq.map((q, i) => <div key={i}><p className="text-slate-200">{q.q}</p><p>{q.a}</p></div>)}
                <Field label="Kit de afiliados"><textarea className={`${input} min-h-20`} value={current.affiliateKit} onChange={(e) => setOffer({ ...current, affiliateKit: e.target.value })} /></Field>
              </div>
            </details>
            {issues.length ? <ul className="space-y-1 rounded-lg border border-orange-400/20 bg-orange-500/5 p-2 text-xs text-orange-200">{issues.map((x, i) => <li key={i}>• {x.where}: “{x.text}” — {x.reason}</li>)}</ul> : <p className="text-xs text-emerald-300">Sem escassez falsa, depoimentos inventados ou números fora do produto.</p>}
          </div>
        ) : <p className="text-sm text-slate-500">Escreva o produto e monte a oferta. Ela só promete o que os capítulos entregam.</p>}
      </div>

      <div className="mt-5 border-t border-white/5 pt-4">
        <div className="mb-2 flex flex-wrap gap-2">
          <button className={btn} disabled={Boolean(busy)} onClick={() => call("review", () => reviewFn({ data: { buildId: b.id } }), (r) => "checks" in r && setChecks({ checks: r.checks as LaunchCheck[], marginCents: (r as { marginCents: number | null }).marginCents }))}><ShieldCheck className="h-4 w-4" /> Conferir pré-venda</button>
          {!b.sales_product_id ? <button className={btn} disabled={Boolean(busy)} onClick={() => call("sales", () => salesFn({ data: { buildId: b.id } }), () => toast.success("Cadastrado em Vendas como rascunho."))}>Cadastrar em Vendas (rascunho)</button> : <Link to="/commerce" className={btn}>Ver em Vendas</Link>}
          <button className={btnPrimary} disabled={Boolean(busy) || b.status === "aprovado_venda" || b.status === "publicado"} onClick={() => { if (confirm("Aprovar este produto para venda? O app confere tudo de novo. Nada é publicado, cobrado ou anunciado automaticamente.")) void call("approve", () => approveFn({ data: { buildId: b.id, confirm: true } }), (r) => { const x = r as unknown as { approved: boolean; checks: LaunchCheck[] }; setChecks({ checks: x.checks, marginCents: null }); toast[x.approved ? "success" : "error"](x.approved ? "Aprovado para venda." : "Ainda há pendências."); }); }}><Rocket className="h-4 w-4" /> Aprovar para venda</button>
        </div>
        {checks ? <ul className="space-y-1">{checks.checks.map((c) => <Ok key={c.key} ok={c.ok}>{c.label}{c.ok ? "" : ` — ${c.detail}`}</Ok>)}{checks.marginCents != null ? <li className="text-xs text-slate-400">Margem por venda: {money(checks.marginCents, b.currency)}</li> : null}</ul> : null}
        {b.status === "aprovado_venda" || b.status === "publicado" ? (
          <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3 text-sm text-slate-300">
            Aprovado em {b.approved_at ? new Date(b.approved_at).toLocaleString("pt-BR") : "—"}. Próximos passos manuais: ative a oferta no <Link to="/checkout" className="text-red-300 underline">Checkout</Link> e, se quiser anunciar, gere um rascunho de campanha (não envia nada):
            <div className="mt-2 flex flex-wrap gap-2">{(["google", "meta", "tiktok"] as const).map((ch) => <button key={ch} className={btn} disabled={Boolean(busy)} onClick={() => call(`camp-${ch}`, () => campaignFn({ data: { buildId: b.id, channel: ch } }), () => toast.success("Rascunho criado em Criar campanha."))}>Rascunho {ch}</button>)}</div>
            {launch.data?.campaign_draft_id ? <Link to="/criar-campanha" className="mt-2 inline-block text-xs text-red-300 underline">Abrir rascunhos de campanha</Link> : null}
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
