import { useId, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Globe2, Info, Megaphone, ShoppingBag, Sparkles, Target, TrendingUp, AlertTriangle, CheckCircle2, PieChart, Trophy, Lightbulb } from "lucide-react";
import type { CommandTrendPoint } from "@/services/command-center-trend";
import type { LiveMetrics } from "@/lib/ninja-data";
import { formatMoney } from "@/lib/ninja-data";
import { useExecutiveBreakdown } from "@/lib/executive-data";
import { buildChannelMix, buildExecutiveInsights, summarizeTrend } from "@/services/executive-overview";

const SERIES = [
  { key: "revenueCents", label: "Receita", color: "#ff1744", money: true },
  { key: "spendCents", label: "Investimento", color: "#ff6600", money: true },
  { key: "conversions", label: "Conversões", color: "#e5e7eb", money: false },
] as const;

/** Brand-limited slice palette: red, amber, neutrals — no off-brand hues. */
const SLICE_COLORS = ["#ff1744", "#ff6600", "#e5e7eb", "#a3001f", "#8b8b94", "#ff8a65"];

type SeriesKey = (typeof SERIES)[number]["key"];
type CtaTo = "/campaigns" | "/sales" | "/track" | "/integrations";

function OriginBadge({ observed, source }: { observed: boolean; source: string }) {
  return (
    <span title={`Fonte: ${source}`} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-wider ${observed ? "border-red-400/30 bg-red-500/[.06] text-red-200" : "border-white/10 text-slate-500"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${observed ? "bg-red-400 shadow-[0_0_6px_#ff0033]" : "bg-slate-600"}`} />
      {observed ? "OBSERVADO" : "SEM DADOS"}
    </span>
  );
}

/** Footer strip with one plain-language reading of the card (reference: insight bar under each chart). */
function InsightStrip({ icon, text, to }: { icon: React.ReactNode; text: string; to?: CtaTo }) {
  const body = (
    <>
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-red-500/15 text-red-300">{icon}</span>
      <span className="flex-1 text-[11px] leading-4 text-slate-300">{text}</span>
      {to && <ArrowUpRight size={13} className="shrink-0 text-slate-500 transition group-hover:text-red-300" />}
    </>
  );
  const cls = "group mt-4 flex items-center gap-2.5 rounded-lg border border-white/6 bg-white/[.025] px-2.5 py-2";
  return to ? <Link to={to} className={`${cls} hover:border-red-400/25`}>{body}</Link> : <div className={cls}>{body}</div>;
}

function CardHeader({ icon, title, right }: { icon: React.ReactNode; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-slate-300">
        <span className="text-red-300">{icon}</span>
        <h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">{title}</h2>
      </div>
      {right}
    </div>
  );
}

function AreaLine({ values, color }: { values: number[]; color: string }) {
  const gid = useId().replace(/:/g, "");
  if (values.length < 2 || values.every((v) => v === 0)) return <div className="h-10 rounded border border-dashed border-white/8" aria-hidden />;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 34 - (v / max) * 30] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-10 w-full" aria-hidden>
      <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".32" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L100,36 L0,36 Z`} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function ChannelCard({ icon, title, subtitle, main, mainLabel, stats, line, observed, source, cta }: {
  icon: React.ReactNode; title: string; subtitle: string; main: string; mainLabel: string;
  stats: Array<{ label: string; value: string }>; line: number[]; observed: boolean; source: string;
  cta: { to: CtaTo; label: string };
}) {
  return (
    <article className="ninja-cyber-panel flex flex-col rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-red-500 to-red-800 text-white shadow-[0_0_18px_rgba(255,0,51,.25)]">{icon}</span>
          <div><h3 className="text-sm font-semibold text-white">{title}</h3><p className="text-[10px] text-slate-500">{subtitle}</p></div>
        </div>
        <OriginBadge observed={observed} source={source} />
      </div>
      <p className="mt-4 text-[10px] text-slate-500">{mainLabel}</p>
      <p className="text-3xl font-semibold tracking-tight text-white">{main}</p>
      <div className="mt-2"><AreaLine values={line} color="#ff1744" /></div>
      <div className="mt-3 grid grid-cols-2 divide-x divide-white/6 border-t border-white/6 pt-3">
        {stats.map((s, i) => <div key={s.label} className={i ? "pl-3" : ""}><p className="text-[9px] text-slate-500">{s.label}</p><p className="text-base font-semibold text-slate-100">{s.value}</p></div>)}
      </div>
      {observed
        ? <InsightStrip icon={<Info size={12} />} text={`Fonte: ${source}.`} />
        : <InsightStrip icon={<ArrowUpRight size={12} />} text={cta.label} to={cta.to} />}
    </article>
  );
}

function PerformanceChart({ trend }: { trend: CommandTrendPoint[] }) {
  const [active, setActive] = useState<Record<SeriesKey, boolean>>({ revenueCents: true, spendCents: true, conversions: true });
  const [hover, setHover] = useState<number | null>(null);
  const summary = useMemo(() => summarizeTrend(trend), [trend]);
  const hasAny = summary.daysWithData > 0;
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
    <article className="ninja-cyber-panel rounded-2xl p-4">
      <CardHeader icon={<TrendingUp size={14} />} title="Desempenho do período" right={
        <div className="flex flex-wrap gap-1.5">
          {SERIES.map((s) => (
            <button key={s.key} type="button" aria-pressed={active[s.key]} onClick={() => setActive((a) => ({ ...a, [s.key]: !a[s.key] }))}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] transition ${active[s.key] ? "border-white/15 bg-white/[.04] text-slate-200" : "border-white/6 text-slate-600"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
            </button>
          ))}
        </div>
      } />
      <div className="mt-3 flex flex-wrap gap-6">
        <div><p className="text-[10px] text-slate-500">Receita</p><p className="text-2xl font-semibold text-white">{hasAny ? formatMoney(summary.revenueCents) : "—"}</p></div>
        <div><p className="text-[10px] text-slate-500">Investimento</p><p className="text-2xl font-semibold text-white">{hasAny ? formatMoney(summary.spendCents) : "—"}</p></div>
        <div><p className="text-[10px] text-slate-500">Conversões</p><p className="text-2xl font-semibold text-white">{hasAny ? summary.conversions.toLocaleString("pt-BR") : "—"}</p></div>
      </div>
      {!hasAny || trend.length < 2 ? (
        <div className="mt-4 grid h-[200px] place-items-center rounded-xl border border-dashed border-white/8 text-center">
          <div><TrendingUp size={18} className="mx-auto text-slate-600" /><p className="mt-2 max-w-xs text-[11px] text-slate-500">{trend.length < 2 ? "Escolha 7 ou 30 dias para ver a evolução diária." : "Sem pedidos pagos nem campanhas registradas no período."}</p></div>
        </div>
      ) : (
        <div className="relative mt-4">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[200px] w-full" role="img" aria-label="Gráfico de receita, investimento e conversões por dia"
            onMouseLeave={() => setHover(null)}
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left) / r.width) * (trend.length - 1)); setHover(Math.max(0, Math.min(trend.length - 1, i))); }}>
            <defs><linearGradient id="execRevenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff1744" stopOpacity=".22" /><stop offset="100%" stopColor="#ff1744" stopOpacity="0" /></linearGradient></defs>
            {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(255,255,255,.05)" />)}
            {paths.filter((p) => p.key === "revenueCents").map((p) => <path key="fill" d={`${p.d} L${W},${H} L0,${H} Z`} fill="url(#execRevenueFill)" />)}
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
      <InsightStrip icon={<Sparkles size={12} />} text={hasAny
        ? `Houve atividade em ${summary.daysWithData} de ${summary.days} dia(s) do período.`
        : "Nenhuma atividade registrada no período escolhido."} />
    </article>
  );
}

function Donut({ slices }: { slices: Array<{ share: number; color: string; label: string }> }) {
  const R = 42, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Participação de cada canal nas conversões">
      <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="16" />
      {slices.map((s) => {
        const len = s.share * C;
        const gap = slices.length > 1 ? Math.min(2, len / 3) : 0;
        const el = <circle key={s.label} cx="60" cy="60" r={R} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-offset} />;
        offset += len;
        return el;
      })}
    </svg>
  );
}

export function ExecutiveOverview({ projectId, period, live, trend }: { projectId?: string; period: string; live?: LiveMetrics; trend: CommandTrendPoint[] }) {
  const { data: breakdown, isError } = useExecutiveBreakdown(projectId, period);
  const insights = useMemo(() => (breakdown ? buildExecutiveInsights(breakdown, (c) => formatMoney(c)) : []), [breakdown]);
  const mix = useMemo(() => buildChannelMix(breakdown?.channels ?? []), [breakdown]);
  const summary = useMemo(() => summarizeTrend(trend), [trend]);
  const m = live;
  const dash = "—";
  const adsObserved = Boolean(m && (m.spendCents > 0 || m.clicks > 0));
  const salesObserved = Boolean(m && m.orders > 0);
  const siteObserved = Boolean(m && m.events > 0);
  const campaignsObserved = Boolean(m && m.campaigns > 0);
  const topCampaigns = breakdown?.campaigns.slice(0, 6) ?? [];
  const maxSpend = Math.max(...topCampaigns.map((c) => c.spendCents), 1);
  const coverage = summary.days ? summary.daysWithData / summary.days : 0;

  return (
    <div className="space-y-3">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ChannelCard icon={<Megaphone size={17} />} title="Anúncios" subtitle="Mídia paga" mainLabel="Investimento" main={adsObserved ? formatMoney(m!.spendCents) : dash}
          stats={[{ label: "ROAS", value: adsObserved && m!.spendCents > 0 && m!.revenueCents > 0 ? `${m!.roas.toFixed(2)}x` : dash }, { label: "Cliques", value: adsObserved ? m!.clicks.toLocaleString("pt-BR") : dash }]}
          line={trend.map((p) => p.spendCents)} observed={adsObserved} source="Campanhas registradas no projeto" cta={{ to: "/campaigns", label: "Registrar a primeira campanha" }} />
        <ChannelCard icon={<ShoppingBag size={17} />} title="Vendas" subtitle="Pedidos pagos" mainLabel="Receita" main={salesObserved ? formatMoney(m!.revenueCents) : dash}
          stats={[{ label: "Pedidos", value: salesObserved ? String(m!.orders) : dash }, { label: "Margem", value: salesObserved && m!.revenueCents > 0 ? `${(m!.margin * 100).toFixed(1)}%` : dash }]}
          line={trend.map((p) => p.revenueCents)} observed={salesObserved} source="Pedidos com status pago" cta={{ to: "/sales", label: "Conectar vendas" }} />
        <ChannelCard icon={<Globe2 size={17} />} title="Site" subtitle="Rastreamento" mainLabel="Visualizações de página" main={siteObserved ? m!.pageViews.toLocaleString("pt-BR") : dash}
          stats={[{ label: "Conversões rastreadas", value: siteObserved ? String(m!.trackedConversions) : dash }, { label: "Eventos", value: siteObserved ? m!.events.toLocaleString("pt-BR") : dash }]}
          line={[]} observed={siteObserved} source="Eventos do NINJA TRACK" cta={{ to: "/track", label: "Instalar rastreamento no site" }} />
        <ChannelCard icon={<Target size={17} />} title="Campanhas" subtitle="Resultado" mainLabel="Conversões" main={campaignsObserved ? m!.conversions.toLocaleString("pt-BR") : dash}
          stats={[{ label: "Campanhas", value: campaignsObserved ? String(m!.campaigns) : dash }, { label: "Custo por conversão", value: campaignsObserved && m!.costPerConversionCents > 0 ? formatMoney(m!.costPerConversionCents) : dash }]}
          line={trend.map((p) => p.conversions)} observed={campaignsObserved} source="Conversões informadas nas campanhas" cta={{ to: "/integrations", label: "Conectar contas de anúncio" }} />
      </section>

      <section className="grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <PerformanceChart trend={trend} />
        <article className="ninja-cyber-panel flex flex-col rounded-2xl p-4">
          <CardHeader icon={<Sparkles size={14} />} title="Leitura executiva" />
          <p className="mt-1 text-[10px] text-slate-500">Regras NINJA aplicadas aos dados observados do período — sem estimativas.</p>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Pontos principais</p>
          <ul className="mt-2 flex-1 space-y-2.5">
            {isError && <li className="text-[11px] text-amber-300">Não foi possível ler os dados agora. Tente de novo em instantes.</li>}
            {!isError && !breakdown && <li className="text-[11px] text-slate-500">Carregando…</li>}
            {insights.map((i) => (
              <li key={i.id} className="flex gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${i.tone === "atencao" ? "border-amber-400/30 bg-amber-500/[.06] text-amber-300" : i.tone === "positivo" ? "border-red-400/30 bg-red-500/[.06] text-red-200" : "border-white/10 bg-white/[.03] text-slate-400"}`}>
                  {i.tone === "atencao" ? <AlertTriangle size={14} /> : i.tone === "positivo" ? <CheckCircle2 size={14} /> : <Lightbulb size={14} />}
                </span>
                <div><p className="text-[12px] font-semibold text-white">{i.title}</p><p className="text-[11px] leading-4 text-slate-400">{i.detail}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-white/6 pt-3">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] text-slate-500">Cobertura dos dados</p>
              <p className="text-lg font-semibold text-white">{summary.days ? `${summary.daysWithData}/${summary.days} dias` : dash}</p>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-white/5" role="progressbar" aria-label="Dias com dados no período" aria-valuenow={summary.daysWithData} aria-valuemin={0} aria-valuemax={summary.days}>
              <div className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400" style={{ width: `${coverage * 100}%` }} />
            </div>
            <p className="mt-1.5 text-[9px] text-slate-600">Quanto mais dias com atividade, mais confiável a leitura.</p>
          </div>
        </article>
      </section>

      <section className="grid gap-3 xl:grid-cols-[1fr_1.6fr]">
        <article className="ninja-cyber-panel flex flex-col rounded-2xl p-4">
          <CardHeader icon={<PieChart size={14} />} title="Mix de canais" />
          {!mix.slices.length ? (
            <p className="mt-6 flex-1 text-[11px] text-slate-500">Nenhuma conversão por canal no período.</p>
          ) : (
            <div className="mt-3 flex flex-1 flex-wrap items-center gap-5">
              <div className="relative">
                <Donut slices={mix.slices.map((s, i) => ({ share: s.share, label: s.channel, color: SLICE_COLORS[i % SLICE_COLORS.length]! }))} />
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><p className="text-xl font-semibold text-white">{mix.total}</p><p className="text-[9px] text-slate-500">conversões</p></div></div>
              </div>
              <ul className="min-w-[140px] flex-1 space-y-2">
                {mix.slices.map((s, i) => (
                  <li key={s.channel} className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="flex items-center gap-2 text-slate-300"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} />{s.channel}</span>
                    <span className="text-white">{Math.round(s.share * 100)}% <span className="text-slate-500">· {s.conversions}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <InsightStrip icon={<PieChart size={12} />} to="/campaigns" text={mix.leader
            ? `${mix.leader.channel} concentra ${Math.round(mix.leader.share * 100)}% das conversões do período.`
            : "Registre campanhas com conversões para ver o peso de cada canal."} />
        </article>

        <article className="ninja-cyber-panel flex flex-col overflow-hidden rounded-2xl p-4">
          <CardHeader icon={<Trophy size={14} />} title="Principais campanhas" right={
            <Link to="/campaigns" className="inline-flex items-center gap-1 text-[10px] text-red-300 hover:text-red-200">Ver todas <ArrowUpRight size={11} /></Link>
          } />
          {!topCampaigns.length ? (
            <p className="mt-6 flex-1 text-[11px] text-slate-500">Nenhuma campanha registrada no período.</p>
          ) : (
            <div className="mt-3 flex-1 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-white/6"><th className="py-2 font-medium">Campanha</th><th className="font-medium">Canal</th><th className="font-medium">Investimento</th><th className="text-right font-medium">Receita atribuída</th><th className="text-right font-medium">ROAS</th><th className="text-right font-medium">Conv.</th></tr>
                </thead>
                <tbody>
                  {topCampaigns.map((c) => (
                    <tr key={c.id} className="border-t border-white/5 transition hover:bg-white/[.02]">
                      <td className="max-w-[180px] truncate py-2.5 font-medium text-slate-100">{c.name}</td>
                      <td className="text-slate-400">{c.channel}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/80" style={{ width: `${Math.max(4, (c.spendCents / maxSpend) * 100)}%` }} /></div>
                          <span className="text-slate-300">{formatMoney(c.spendCents)}</span>
                        </div>
                      </td>
                      <td className="text-right text-slate-300">{c.revenueCents ? formatMoney(c.revenueCents) : "—"}</td>
                      <td className="text-right font-semibold text-white">{c.roas !== null && c.revenueCents > 0 ? `${c.roas.toFixed(2)}x` : "—"}</td>
                      <td className="text-right text-slate-300">{c.conversions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {breakdown && breakdown.unattributedRevenueCents > 0 && (
            <InsightStrip icon={<Info size={12} />} text={`${formatMoney(breakdown.unattributedRevenueCents)} de receita sem campanha vinculada.`} />
          )}
        </article>
      </section>
    </div>
  );
}
