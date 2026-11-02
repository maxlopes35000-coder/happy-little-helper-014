import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, FlaskConical, Info, Lightbulb, TrendingDown, TrendingUp } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { FUNNEL_ROW_CAP, useFunnelSources } from "../lib/funnel-data";
import { CONFIDENCE_LABEL, MIN_SAMPLE, buildFunnel, simulateOffer, validateOfferSim, type ChannelRow, type Confidence, type Detection, type FunnelResult } from "../services/funnel-lab";

const TITLE = "Funil de vendas — NINJA PROMAX";
const DESCRIPTION = "Veja em que etapa as pessoas desistem, de qual canal vêm as vendas, compare campanhas e simule uma mudança de preço antes de mexer na oferta.";

export const Route = createFileRoute("/funnels")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FunnelsPage,
});

const PERIODS = [7, 30, 90] as const;

const pct = (v: number | null, digits = 1) => (v === null ? "—" : `${(v * 100).toFixed(digits).replace(".", ",")}%`);
const confTone: Record<Confidence, string> = { insuficiente: "text-slate-400 border-white/10", baixa: "text-orange-300 border-orange-400/30", media: "text-slate-200 border-white/20", alta: "text-emerald-300 border-emerald-400/30" };
function ConfBadge({ c }: { c: Confidence | null }) {
  if (!c) return null;
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] ${confTone[c]}`}>{CONFIDENCE_LABEL[c]}</span>;
}
const money = (totals: Record<string, number>) => {
  const e = Object.entries(totals);
  return e.length ? e.map(([cur, c]) => formatMoney(c, cur)).join(" + ") : "—";
};

function FunnelsPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const [days, setDays] = useState<number>(30);
  const sources = useFunnelSources(projectId, days);
  const result = useMemo(() => (sources.data ? buildFunnel(sources.data, { campaignNames: sources.data.campaignNames }) : null), [sources.data]);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="DADOS // FUNIL" title="Funil de vendas" description="Cada etapa mostra de onde vem o número e quanto dá para confiar nele. Só entram dados reais; demonstração fica de fora. Nada aqui muda sua oferta ou suas campanhas." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Período">
              {PERIODS.map((d) => (
                <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} className={`rounded-lg border px-3 py-1.5 text-xs ${days === d ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300 hover:border-white/25"}`}>Últimos {d} dias</button>
              ))}
              {sources.isFetching ? <span className="text-[11px] text-slate-500">Atualizando…</span> : null}
            </div>

            {sources.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">Não foi possível ler os dados do funil. Nada foi calculado.</p> : null}
            {sources.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : null}
            {sources.data?.truncated.length ? <p className="text-[11px] text-orange-300">Cobertura parcial: {sources.data.truncated.join(", ")} passaram de {FUNNEL_ROW_CAP.toLocaleString("pt-BR")} registros no período. Escolha um período menor para ver tudo.</p> : null}

            {result ? (
              <>
                <Stages result={result} />
                <Detections items={result.detections} />
                <div className="grid gap-5 xl:grid-cols-2">
                  <ChannelTable title="De onde vêm as vendas (canal)" rows={result.channels} tracked={result.visitors > 0} note="Visitas pela primeira origem da visita no período; vendas pela origem gravada no pedido." />
                  <ChannelTable title="Comparar campanhas" rows={result.campaigns} tracked={result.visitors > 0} note="Agrupado pela campanha do link (UTM) ou pela campanha ligada ao pedido." />
                </div>
                <Abandon result={result} />
                <OfferSimulator result={result} products={sources.data?.products ?? []} />
                {result.excludedNonObserved ? <p className="text-[11px] text-slate-500">{result.excludedNonObserved} registro(s) de demonstração ou estimativa ficaram de fora.</p> : null}
              </>
            ) : null}
          </div>
        )}
      </main>
    </AppShell>
  );
}

function Stages({ result }: { result: FunnelResult }) {
  const max = Math.max(1, ...result.stages.filter((s) => s.measured).map((s) => s.count));
  return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Etapas do funil">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-base font-semibold text-white">Etapas</h2><p className="text-[11px] text-slate-500">Conversão de cada etapa em relação à anterior que foi medida.</p></div>
        <div className="text-right text-xs text-slate-400">
          <p>Vendas pagas: <span className="font-mono text-white">{result.paidOrders}</span> · Receita: <span className="font-mono text-white">{money(result.revenue)}</span></p>
          <p>Visita → compra: <span className="font-mono text-white">{pct(result.overallRate, 2)}</span></p>
        </div>
      </div>
      <ol className="mt-4 space-y-3">
        {result.stages.map((s) => (
          <li key={s.id} className="rounded-xl border border-white/6 bg-white/[.02] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-white">{s.label}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {s.measured ? <span className="font-mono text-lg text-white">{s.count.toLocaleString("pt-BR")}</span> : <span className="text-slate-500">Não medida</span>}
                {s.inconsistent ? <span className="rounded-full border border-orange-400/30 px-2 py-0.5 text-[10px] text-orange-300">Maior que a etapa anterior</span> : null}
                {s.rate !== null ? <span className="text-slate-300">{pct(s.rate)} passaram</span> : null}
                <ConfBadge c={s.previousCount !== null ? s.confidence : null} />
              </div>
            </div>
            {s.measured ? <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/70" style={{ width: `${Math.max(2, (s.count / max) * 100)}%` }} /></div> : null}
            <p className="mt-1.5 text-[10px] text-slate-500">Fonte: {s.source}{!s.measured ? " — sem registros no período, por isso fica fora da conta (não é zero)." : ""}{s.confidence === "insuficiente" && s.previousCount !== null ? ` Menos de ${MIN_SAMPLE} na etapa anterior: sem conclusão.` : ""}</p>
          </li>
        ))}
      </ol>
      {!result.stages[0]?.measured ? <p className="mt-3 text-[11px] text-orange-300">Visitas não medidas: instale o script de rastreamento no seu site em <Link to="/track" className="underline">Rastreamento</Link>.</p> : null}
    </section>
  );
}

const DET_ICON: Record<Detection["kind"], typeof Info> = { perda: TrendingDown, pagamento: AlertTriangle, cobertura: Info, canal_fraco: TrendingDown, canal_forte: TrendingUp, amostra: Info };

function Detections({ items }: { items: Detection[] }) {
  return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="O que o NINJA encontrou">
      <h2 className="flex items-center gap-2 text-base font-semibold text-white"><Lightbulb size={16} className="text-red-300" />O que o NINJA encontrou</h2>
      <p className="text-[11px] text-slate-500">Regras fixas sobre os seus números. As causas são hipóteses para testar, não certezas.</p>
      {!items.length ? <p className="mt-3 text-sm text-slate-400">Nenhum ponto de atenção com os dados atuais.</p> : null}
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {items.map((d) => {
          const Icon = DET_ICON[d.kind];
          return (
            <li key={d.id} className="rounded-xl border border-white/6 bg-white/[.02] p-4">
              <div className="flex items-start justify-between gap-2"><p className="flex items-start gap-2 text-sm font-medium text-white"><Icon size={14} className="mt-0.5 shrink-0 text-red-300" />{d.title}</p><ConfBadge c={d.confidence} /></div>
              <p className="mt-2 text-[11px] uppercase tracking-wide text-slate-500">Números</p>
              <ul className="text-xs text-slate-300">{d.evidence.map((e) => <li key={e}>• {e}</li>)}</ul>
              <p className="mt-2 text-[11px] uppercase tracking-wide text-slate-500">Possíveis causas</p>
              <ul className="text-xs text-slate-300">{d.hypotheses.map((h) => <li key={h}>• {h}</li>)}</ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ChannelTable({ title, rows, tracked, note }: { title: string; rows: ChannelRow[]; tracked: boolean; note: string }) {
  return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label={title}>
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <p className="text-[11px] text-slate-500">{note}</p>
      {!rows.length ? <p className="mt-3 text-sm text-slate-400">Sem visitas nem vendas no período.</p> : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="text-slate-500"><tr><th className="py-1.5 font-normal">Origem</th><th className="font-normal">Visitas</th><th className="font-normal">Vendas</th><th className="font-normal">Conversão</th><th className="font-normal">Receita</th></tr></thead>
            <tbody>
              {rows.slice(0, 15).map((r) => (
                <tr key={r.key} className="border-t border-white/5 text-slate-200">
                  <td className="max-w-[160px] truncate py-2">{r.label}</td>
                  <td className="font-mono">{tracked ? r.visitors : "—"}</td>
                  <td className="font-mono">{r.paidOrders}</td>
                  <td><span className="font-mono">{pct(r.rate, 2)}</span> {r.rate !== null ? <ConfBadge c={r.confidence} /> : null}</td>
                  <td className="font-mono">{money(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!tracked ? <p className="mt-2 text-[10px] text-slate-500">Sem visitas medidas, a conversão por origem não é calculada.</p> : null}
        </div>
      )}
    </section>
  );
}

function Abandon({ result }: { result: FunnelResult }) {
  const a = result.abandonment;
  if (!a.started) return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5"><h2 className="text-base font-semibold text-white">Desistência no checkout</h2><p className="mt-2 text-sm text-slate-400">Nenhum checkout do app iniciado no período.</p></section>
  );
  const items: [string, number][] = [["Pagos", a.paid], ["Parados sem pagar", a.stuck], ["Pagamento recusado", a.failed], ["Expirados", a.expired], ["Cancelados", a.cancelled]];
  return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Desistência no checkout">
      <h2 className="text-base font-semibold text-white">Desistência no checkout</h2>
      <p className="text-[11px] text-slate-500">{a.started} checkout(s) iniciados no app. Fonte: sessões de checkout.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {items.map(([l, v]) => <div key={l} className="rounded-lg border border-white/6 bg-white/[.02] p-3"><p className="text-[10px] text-slate-400">{l}</p><p className="font-mono text-lg text-white">{v}</p><p className="text-[10px] text-slate-500">{pct(v / a.started)}</p></div>)}
      </div>
    </section>
  );
}

function parseMoney(raw: string): number {
  const s = raw.trim();
  if (!s) return NaN;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

function OfferSimulator({ result, products }: { result: FunnelResult; products: { id: string; name: string; price_cents: number; cost_cents: number; currency: string }[] }) {
  const observedRate = result.overallRate;
  const canObserve = observedRate !== null && observedRate > 0 && result.visitors >= MIN_SAMPLE;
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const product = products.find((p) => p.id === productId) ?? null;
  const [visitors, setVisitors] = useState(String(result.visitors || 1000));
  const [rateInput, setRateInput] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [change, setChange] = useState("0");

  const currency = product?.currency ?? "BRL";
  const priceCents = price ? parseMoney(price) : product?.price_cents ?? NaN;
  const costCents = cost ? parseMoney(cost) : product && product.cost_cents > 0 ? product.cost_cents : null;
  const useObserved = canObserve && !rateInput.trim();
  const rate = useObserved ? observedRate! : Number(rateInput.replace(",", ".")) / 100;
  const simInput = {
    visitors: Number(visitors), conversionRate: rate, conversionOrigin: useObserved ? "OBSERVADO" as const : "INFORMADO" as const,
    priceCents, unitCostCents: costCents !== null && Number.isFinite(costCents) ? costCents : null,
    newPriceCents: parseMoney(newPrice), conversionChangePct: Number(change.replace(",", ".")),
  };
  const error = validateOfferSim(simInput);
  const sim = error ? null : simulateOffer(simInput);
  const f = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
  const fmt = (c: number | null) => (c === null ? "—" : formatMoney(Math.round(c), currency));

  return (
    <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Simular mudança de oferta">
      <h2 className="flex items-center gap-2 text-base font-semibold text-white"><FlaskConical size={16} className="text-red-300" />Simular mudança de preço</h2>
      <p className="text-[11px] text-slate-500">Conta feita só no seu navegador. Nada é alterado no produto, no checkout ou nas campanhas.</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div className="grid gap-3 sm:grid-cols-2">
          {products.length ? (
            <label className="block text-xs text-slate-300 sm:col-span-2">Produto (preço e custo cadastrados)<select value={productId} onChange={(e) => { setProductId(e.target.value); setPrice(""); setCost(""); }} className={f}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          ) : <p className="text-[11px] text-slate-500 sm:col-span-2">Nenhum produto cadastrado: informe preço e custo à mão.</p>}
          <label className="block text-xs text-slate-300">Visitas a considerar<input value={visitors} onChange={(e) => setVisitors(e.target.value)} inputMode="numeric" className={f} /></label>
          <label className="block text-xs text-slate-300">Conversão atual (%)
            <input value={rateInput} onChange={(e) => setRateInput(e.target.value)} inputMode="decimal" placeholder={canObserve ? `${pct(observedRate, 2)} observada` : "Informe, ex.: 2"} className={f} />
            <span className="mt-0.5 block text-[10px] text-slate-500">{useObserved ? "Usando a conversão observada no período." : canObserve ? "Usando o valor que você digitou." : `Sem conversão observada confiável (precisa de ${MIN_SAMPLE}+ visitas e vendas).`}</span>
          </label>
          <label className="block text-xs text-slate-300">Preço atual<input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder={product ? formatMoney(product.price_cents, currency) : "97,00"} className={f} /></label>
          <label className="block text-xs text-slate-300">Custo por venda<input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder={product && product.cost_cents > 0 ? formatMoney(product.cost_cents, currency) : "Sem custo cadastrado"} className={f} /></label>
          <label className="block text-xs text-slate-300">Novo preço<input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} inputMode="decimal" placeholder="127,00" className={f} /></label>
          <label className="block text-xs text-slate-300">Quanto a conversão muda (%)<input value={change} onChange={(e) => setChange(e.target.value)} inputMode="decimal" placeholder="-10" className={f} /><span className="mt-0.5 block text-[10px] text-slate-500">Suposição sua: −10 = 10% menos compradores.</span></label>
        </div>
        <div className="rounded-xl border border-white/6 bg-white/[.02] p-4">
          {(!useObserved && !rateInput.trim()) || !newPrice.trim() ? <p className="text-sm text-slate-400">Preencha a conversão atual e o novo preço para ver a conta.</p> : error ? <p className="text-sm text-slate-400">{error}</p> : sim ? (
            <div className="space-y-3 text-sm">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500"><tr><th className="font-normal" /><th className="font-normal">Hoje</th><th className="font-normal">Simulado</th></tr></thead>
                <tbody className="text-slate-200">
                  <tr className="border-t border-white/5"><td className="py-1.5">Conversão</td><td className="font-mono">{pct(simInput.conversionRate, 2)}</td><td className="font-mono">{pct(sim.simulated.conversionRate, 2)}</td></tr>
                  <tr className="border-t border-white/5"><td className="py-1.5">Pedidos</td><td className="font-mono">{sim.current.orders.toFixed(1).replace(".", ",")}</td><td className="font-mono">{sim.simulated.orders.toFixed(1).replace(".", ",")}</td></tr>
                  <tr className="border-t border-white/5"><td className="py-1.5">Receita</td><td className="font-mono">{fmt(sim.current.revenueCents)}</td><td className="font-mono">{fmt(sim.simulated.revenueCents)}</td></tr>
                  <tr className="border-t border-white/5"><td className="py-1.5">Lucro bruto</td><td className="font-mono">{fmt(sim.current.profitCents)}</td><td className="font-mono">{fmt(sim.simulated.profitCents)}</td></tr>
                </tbody>
              </table>
              <p className="text-xs text-slate-300">Para empatar no {sim.breakEvenBasis} com o novo preço, a conversão precisa ficar em pelo menos <span className="font-mono text-white">{pct(sim.breakEvenRate, 2)}</span>.</p>
              <div className="text-[10px] text-slate-500">
                <p className="uppercase tracking-wide">De onde vêm os números</p>
                <p>Conversão: {simInput.conversionOrigin === "OBSERVADO" ? "OBSERVADO no funil" : "INFORMADO por você"} · Preço/custo: {price || cost ? "INFORMADO por você" : product ? "cadastro do produto" : "INFORMADO por você"} · Mudança na conversão: suposição sua (NINJA ESTIMATE)</p>
                <ul className="mt-1">{sim.formulas.map((x) => <li key={x}>• {x}</li>)}</ul>
                {sim.excluded.map((x) => <p key={x} className="text-orange-300">{x}</p>)}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
