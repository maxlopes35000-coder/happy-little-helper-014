import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Globe2, Info, Megaphone, ShoppingBag, Sparkles, Target, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { CommandTrendPoint } from "@/services/command-center-trend";
import type { LiveMetrics } from "@/lib/ninja-data";
import { formatMoney } from "@/lib/ninja-data";
import { useExecutiveBreakdown } from "@/lib/executive-data";
import { buildExecutiveInsights } from "@/services/executive-overview";

const SERIES = [
  { key: "revenueCents", label: "Receita", color: "#ff1744", money: true },
  { key: "spendCents", label: "Investimento", color: "#ff6600", money: true },
  { key: "conversions", label: "Conversões", color: "#e5e7eb", money: false },
] as const;

type SeriesKey = (typeof SERIES)[number]["key"];

function OriginBadge({ observed, source }: { observed: boolean; source: string }) {
  return (
    <span title={`Fonte: ${source}`} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 font-mono text-[7px] tracking-wider ${observed ? "border-red-400/25 text-red-200" : "border-white/10 text-slate-500"}`}>
      <Info size={8} /> {observed ? "OBSERVADO" : "SEM DADOS"}
    </span>
  );
}

function MiniLine({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2 || values.every((v) => v === 0)) return <div className="h-8 rounded border border-dashed border-white/8" aria-hidden />;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${30 - (v / max) * 26}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function ChannelCard({ icon, title, subtitle, main, mainLabel, stats, line, observed, source, cta }: {
  icon: React.ReactNode; title: string; subtitle: string; main: string; mainLabel: string;
  stats: Array<{ label: string; value: string }>; line: number[]; observed: boolean; source: string;
  cta: { to: "/campaigns" | "/sales" | "/track" | "/integrations"; label: string };
}) {
  return (
    <article className="ninja-cyber-panel flex flex-col rounded-xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-red-400/25 bg-red-500/[.08] text-red-200">{icon}</span>
          <div><h3 className="text-sm font-semibold text-white">{title}</h3><p className="text-[10px] text-slate-500">{subtitle}</p></div>
        </div>
        <OriginBadge observed={observed} source={source} />
      </div>
      <p className="mt-4 text-[10px] text-slate-500">{mainLabel}</p>
      <p className="text-2xl font-semibold tracking-tight text-white">{main}</p>
      <div className="mt-2"><MiniLine values={line} color="#ff1744" /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/6 pt-3">
        {stats.map((s) => <div key={s.label}><p className="text-[9px] text-slate-500">{s.label}</p><p className="text-sm font-semibold text-slate-200">{s.value}</p></div>)}
      </div>
      {!observed && <Link to={cta.to} className="mt-3 inline-flex items-center gap-1 text-[10px] text-red-300 hover:text-red-200">{cta.label} <ArrowUpRight size={11} /></Link>}
    </article>
  );
}

function PerformanceChart({ trend }: { trend: CommandTrendPoint[] }) {
  const [active, setActive] = useState<Record<SeriesKey, boolean>>({ revenueCents: true, spendCents: true, conversions: true });
  const [hover, setHover] = useState<number | null>(null);
  const hasAny = trend.some((p) => p.revenueCents || p.spendCents || p.conversions);
  const W = 600, H = 200;
  const x = (i: number) => (trend.length > 1 ? (i / (trend.length - 1)) * W : W / 2);
  const paths = SERIES.filter((s) => active[s.key]).map((s) => {
    const vals = trend.map((p) => p[s.key]);
    const max = Math.max(...vals, 1);
    const d = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${(H - 12 - (v / max) * (H - 30)).toFixed(1)}`).join(" ");
    return { ...s, d };
  });
  const point = hover !== null ? trend[hover] : null;

  return (
    <article className="ninja-cyber-panel rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">DESEMPENHO</p><h2 className="mt-1 text-sm font-semibold text-white">Receita, investimento e conversões por dia</h2></div>
        <div className="flex flex-wrap gap-1.5">
          {SERIES.map((s) => (
            <button key={s.key} type="button" aria-pressed={active[s.key]} onClick={() => setActive((a) => ({ ...a, [s.key]: !a[s.key] }))}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] ${active[s.key] ? "border-white/15 text-slate-200" : "border-white/6 text-slate-600"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
            </button>
          ))}
        </div>
      </div>
      {!hasAny || trend.length < 2 ? (
        <div className="mt-4 grid h-[220px] place-items-center rounded-lg border border-dashed border-white/8 text-center">
          <div><TrendingUp size={18} className="mx-auto text-slate-600" /><p className="mt-2 max-w-xs text-[11px] text-slate-500">{trend.length < 2 ? "Escolha 7 ou 30 dias para ver a evolução diária." : "Sem pedidos pagos nem campanhas registradas no período."}</p></div>
        </div>
      ) : (
        <div className="relative mt-4">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[220px] w-full" role="img" aria-label="Gráfico de receita, investimento e conversões por dia"
            onMouseLeave={() => setHover(null)}
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left) / r.width) * (trend.length - 1)); setHover(Math.max(0, Math.min(trend.length - 1, i))); }}>
            {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(255,255,255,.05)" />)}
            {paths.map((p) => <path key={p.key} d={p.d} fill="none" stroke={p.color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />)}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="rgba(255,255,255,.2)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
          </svg>
          {point && (
            <div className="pointer-events-none absolute top-2 rounded-lg border border-white/10 bg-black/85 px-3 py-2 text-[10px]" style={{ left: `min(calc(${(x(hover!) / W) * 100}% + 8px), calc(100% - 170px))` }}>
              <p className="font-mono text-slate-400">{new Date(point.date + "T12:00:00").toLocaleDateString("pt-BR")}</p>
              {SERIES.map((s) => <p key={s.key} className="flex justify-between gap-4"><span style={{ color: s.color }}>{s.label}</span><span className="text-white">{s.money ? formatMoney(point[s.key]) : point[s.key]}</span></p>)}
            </div>
          )}
          <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-600">
            <span>{new Date(trend[0]!.date + "T12:00:00").toLocaleDateString("pt-BR")}</span>
            <span>Cada linha usa sua própria escala</span>
            <span>{new Date(trend.at(-1)!.date + "T12:00:00").toLocaleDateString("pt-BR")}</span>
          </div>
        </div>
      )}
    </article>
  );
}

export function ExecutiveOverview({ projectId, period, live, trend }: { projectId?: string; period: string; live?: LiveMetrics; trend: CommandTrendPoint[] }) {
  const { data: breakdown, isError } = useExecutiveBreakdown(projectId, period);
  const insights = useMemo(() => (breakdown ? buildExecutiveInsights(breakdown, (c) => formatMoney(c)) : []), [breakdown]);
  const m = live;
  const dash = "—";
  const adsObserved = Boolean(m && (m.spendCents > 0 || m.clicks > 0));
  const salesObserved = Boolean(m && m.orders > 0);
  const siteObserved = Boolean(m && m.events > 0);
  const campaignsObserved = Boolean(m && m.campaigns > 0);
  const maxChannel = Math.max(...(breakdown?.channels.map((c) => c.conversions) ?? [0]), 1);

  return (
    <div className="space-y-3">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ChannelCard icon={<Megaphone size={16} />} title="Anúncios" subtitle="Mídia paga" mainLabel="Investimento" main={adsObserved ? formatMoney(m!.spendCents) : dash}
          stats={[{ label: "ROAS", value: adsObserved && m!.spendCents > 0 && m!.revenueCents > 0 ? `${m!.roas.toFixed(2)}x` : dash }, { label: "Cliques", value: adsObserved ? m!.clicks.toLocaleString("pt-BR") : dash }]}
          line={trend.map((p) => p.spendCents)} observed={adsObserved} source="Campanhas registradas no projeto" cta={{ to: "/campaigns", label: "Registrar campanha" }} />
        <ChannelCard icon={<ShoppingBag size={16} />} title="Vendas" subtitle="Pedidos pagos" mainLabel="Receita" main={salesObserved ? formatMoney(m!.revenueCents) : dash}
          stats={[{ label: "Pedidos", value: salesObserved ? String(m!.orders) : dash }, { label: "Margem", value: salesObserved && m!.revenueCents > 0 ? `${(m!.margin * 100).toFixed(1)}%` : dash }]}
          line={trend.map((p) => p.revenueCents)} observed={salesObserved} source="Pedidos com status pago" cta={{ to: "/sales", label: "Conectar vendas" }} />
        <ChannelCard icon={<Globe2 size={16} />} title="Site" subtitle="Rastreamento" mainLabel="Visualizações de página" main={siteObserved ? m!.pageViews.toLocaleString("pt-BR") : dash}
          stats={[{ label: "Conversões rastreadas", value: siteObserved ? String(m!.trackedConversions) : dash }, { label: "Eventos", value: siteObserved ? m!.events.toLocaleString("pt-BR") : dash }]}
          line={[]} observed={siteObserved} source="Eventos do NINJA TRACK" cta={{ to: "/track", label: "Instalar rastreamento" }} />
        <ChannelCard icon={<Target size={16} />} title="Campanhas" subtitle="Resultado" mainLabel="Conversões" main={campaignsObserved ? m!.conversions.toLocaleString("pt-BR") : dash}
          stats={[{ label: "Campanhas", value: campaignsObserved ? String(m!.campaigns) : dash }, { label: "Custo por conversão", value: campaignsObserved && m!.costPerConversionCents > 0 ? formatMoney(m!.costPerConversionCents) : dash }]}
          line={trend.map((p) => p.conversions)} observed={campaignsObserved} source="Conversões informadas nas campanhas" cta={{ to: "/integrations", label: "Conectar contas de anúncio" }} />
      </section>

      <section className="grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <PerformanceChart trend={trend} />
        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center gap-2 text-red-300"><Sparkles size={14} /><p className="font-mono text-[8px] tracking-[.2em]">LEITURA EXECUTIVA</p></div>
          <p className="mt-1 text-[10px] text-slate-500">Regras NINJA aplicadas aos dados observados do período — sem estimativas.</p>
          <ul className="mt-4 space-y-3">
            {isError && <li className="text-[11px] text-amber-300">Não foi possível ler os dados agora. Tente de novo em instantes.</li>}
            {!isError && !breakdown && <li className="text-[11px] text-slate-500">Carregando…</li>}
            {insights.map((i) => (
              <li key={i.id} className="flex gap-3">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border ${i.tone === "atencao" ? "border-amber-400/30 text-amber-300" : i.tone === "positivo" ? "border-red-400/30 text-red-200" : "border-white/10 text-slate-400"}`}>
                  {i.tone === "atencao" ? <AlertTriangle size={13} /> : i.tone === "positivo" ? <CheckCircle2 size={13} /> : <Info size={13} />}
                </span>
                <div><p className="text-[12px] font-semibold text-white">{i.title}</p><p className="text-[11px] leading-4 text-slate-400">{i.detail}</p></div>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="grid gap-3 xl:grid-cols-[1fr_1.6fr]">
        <article className="ninja-cyber-panel rounded-xl p-4">
          <p className="font-mono text-[8px] tracking-[.2em] text-red-300">CANAIS</p>
          <h2 className="mt-1 text-sm font-semibold text-white">Conversões por canal</h2>
          {!breakdown?.channels.length ? (
            <p className="mt-6 text-[11px] text-slate-500">Nenhuma campanha no período.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {breakdown.channels.map((c) => (
                <div key={c.channel}>
                  <div className="flex justify-between text-[11px]"><span className="text-slate-300">{c.channel}</span><span className="text-white">{c.conversions} <span className="text-slate-500">· {formatMoney(c.spendCents)}</span></span></div>
                  <div className="mt-1 h-2 rounded-full bg-white/5"><div className="h-2 rounded-full bg-gradient-to-r from-red-700 to-red-400" style={{ width: `${Math.max(3, (c.conversions / maxChannel) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </article>
        <article className="ninja-cyber-panel overflow-hidden rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">CAMPANHAS</p><h2 className="mt-1 text-sm font-semibold text-white">Principais campanhas do período</h2></div>
            <Link to="/campaigns" className="inline-flex items-center gap-1 text-[10px] text-red-300 hover:text-red-200">Ver todas <ArrowUpRight size={11} /></Link>
          </div>
          {!breakdown?.campaigns.length ? (
            <p className="mt-6 text-[11px] text-slate-500">Nenhuma campanha registrada no período.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-wider text-slate-500">
                  <tr><th className="py-2 font-medium">Campanha</th><th className="font-medium">Canal</th><th className="text-right font-medium">Investimento</th><th className="text-right font-medium">Receita atribuída</th><th className="text-right font-medium">ROAS</th><th className="text-right font-medium">Conv.</th></tr>
                </thead>
                <tbody>
                  {breakdown.campaigns.slice(0, 6).map((c) => (
                    <tr key={c.id} className="border-t border-white/5">
                      <td className="max-w-[180px] truncate py-2 text-slate-200">{c.name}</td>
                      <td className="text-slate-400">{c.channel}</td>
                      <td className="text-right text-slate-300">{formatMoney(c.spendCents)}</td>
                      <td className="text-right text-slate-300">{c.revenueCents ? formatMoney(c.revenueCents) : "—"}</td>
                      <td className="text-right text-white">{c.roas !== null && c.revenueCents > 0 ? `${c.roas.toFixed(2)}x` : "—"}</td>
                      <td className="text-right text-slate-300">{c.conversions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {breakdown.unattributedRevenueCents > 0 && <p className="mt-2 text-[10px] text-slate-500">{formatMoney(breakdown.unattributedRevenueCents)} de receita sem campanha vinculada.</p>}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
