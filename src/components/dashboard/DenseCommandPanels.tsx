import { Activity, AlertTriangle, Gauge, Radio, ShieldCheck, Zap } from "lucide-react";
import type { CommandTrendPoint } from "@/services/command-center-trend";
import { formatMoney } from "@/lib/ninja-data";

function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return <div className="grid h-10 place-items-center rounded-md border border-dashed border-white/8 text-[8px] text-slate-600">SEM SÉRIE OBSERVADA</div>;
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const path = values.map((v, i) => {
    const x = (i / Math.max(values.length - 1, 1)) * 100;
    const y = 88 - ((v - min) / Math.max(max - min, 1)) * 72;
    return (i ? "L" : "M") + " " + x + " " + y;
  }).join(" ");
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-10 w-full" role="img" aria-label={label}>
    <path d={path} fill="none" stroke="#ff1744" strokeWidth="2" vectorEffect="non-scaling-stroke" />
  </svg>;
}

function Kpi({ label, value, values }: { label: string; value: string; values: number[] }) {
  const previous = values.at(-2) ?? 0;
  const current = values.at(-1) ?? 0;
  const delta = values.length >= 2 && previous > 0 ? ((current - previous) / previous) * 100 : null;
  return <article className="ninja-cyber-panel rounded-xl p-3.5">
    <div className="flex items-center justify-between gap-2"><span className="font-mono text-[8px] tracking-[.18em] text-slate-600">{label}</span><span className={`rounded-full border px-1.5 py-0.5 text-[7px] ${delta === null ? "border-white/8 text-slate-500" : delta >= 0 ? "border-emerald-400/20 text-emerald-300" : "border-red-400/20 text-red-300"}`}>{delta === null ? "SEM COMPARAÇÃO" : (delta >= 0 ? "+" : "") + delta.toFixed(1) + "%"}</span></div>
    <div className="mt-2 grid grid-cols-[1fr_72px] items-end gap-2"><div><p className="text-xl font-semibold text-white">{value}</p><p className="mt-1 text-[8px] text-slate-600">{values.length >= 2 ? "TENDÊNCIA OBSERVADA" : "ESTADO ATUAL"}</p></div><Sparkline values={values} label={"Tendência observada de " + label} /></div>
  </article>;
}

export function DenseCommandPanels({ trend, hasData }: { trend: CommandTrendPoint[]; hasData: boolean }) {
  const revenue = trend.map((x) => x.revenueCents);
  const spend = trend.map((x) => x.spendCents);
  const conversions = trend.map((x) => x.conversions);
  const clicks = trend.map((x) => x.clicks);
  const latest = trend.at(-1);
  const observed = hasData && Boolean(latest);
  const totalRevenue = trend.reduce((s, x) => s + x.revenueCents, 0);
  const totalSpend = trend.reduce((s, x) => s + x.spendCents, 0);
  const totalConversions = trend.reduce((s, x) => s + x.conversions, 0);
  const roasObserved = totalSpend > 0 && totalRevenue > 0 ? totalRevenue / totalSpend : null;
  const gaugeAngle = roasObserved === null ? 0 : Math.min(360, Math.max(1, roasObserved * 90));

  return <div className="mt-3 space-y-3">
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="RECEITA" value={observed ? formatMoney(latest!.revenueCents) : "—"} values={revenue} />
      <Kpi label="INVESTIMENTO" value={observed ? formatMoney(latest!.spendCents) : "—"} values={spend} />
      <Kpi label="CONVERSÕES" value={observed ? String(latest!.conversions) : "—"} values={conversions} />
      <Kpi label="CLIQUES" value={observed ? String(latest!.clicks) : "—"} values={clicks} />
    </section>

    <section className="grid gap-3 xl:grid-cols-[1.35fr_.65fr]">
      <article className="ninja-cyber-panel min-h-[280px] rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA CORE // TELEMETRIA</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxo de operação observado</h2></div><span className="flex items-center gap-1.5 font-mono text-[8px] text-slate-500"><span className="ninja-cyber-led" /> {hasData ? "DADOS REAIS" : "AGUARDANDO FONTE"}</span></div>
        <div className="relative mt-5 grid min-h-[210px] place-items-center overflow-hidden rounded-xl border border-white/6 bg-[radial-gradient(circle,rgba(255,0,51,.08),transparent_62%)]">
          <div className="absolute h-40 w-40 animate-[spin_18s_linear_infinite] rounded-full border border-red-500/20 border-dashed" />
          <div className="absolute h-28 w-28 animate-[spin_10s_linear_infinite_reverse] rounded-full border border-red-400/20" />
          <div className="absolute h-16 w-16 rounded-full border border-red-400/30 bg-red-500/[.08] shadow-[0_0_35px_rgba(255,0,51,.18)]"><div className="grid h-full place-items-center"><Radio size={18} className="text-red-200" /></div></div>
          <div className="absolute inset-x-5 bottom-4 grid grid-cols-3 gap-2 text-center font-mono text-[8px] text-slate-600"><span>FONTE → DADO</span><span>DADO → INTELIGÊNCIA</span><span>INTELIGÊNCIA → AÇÃO</span></div>
          {!hasData && <div className="absolute inset-0 grid place-items-center bg-black/35"><p className="rounded-lg border border-white/8 bg-black/75 px-3 py-2 text-[9px] text-slate-500">Sem eventos observados para alimentar o núcleo.</p></div>}
        </div>
      </article>

      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">ROAS</p><h2 className="mt-1 text-sm font-semibold text-white">Receita / investimento</h2></div><Gauge size={16} className="text-red-300" /></div>
        <div className="mx-auto mt-5 grid h-40 w-40 place-items-center rounded-full p-2 shadow-[0_0_45px_rgba(255,0,51,.08)]" style={{ background: "conic-gradient(from 220deg, rgba(255,0,51,.9) 0deg, rgba(255,0,51,.9) " + gaugeAngle + "deg, rgba(255,255,255,.04) " + gaugeAngle + "deg, rgba(255,255,255,.04) 360deg)" }}><div className="grid h-full w-full place-items-center rounded-full bg-[#07070a] text-center"><p className="font-mono text-[8px] text-slate-600">ROAS OBSERVADO</p><p className="mt-1 text-2xl font-semibold text-white">{roasObserved !== null ? roasObserved.toFixed(2) + "x" : "—"}</p><p className="font-mono text-[7px] text-red-300">{roasObserved !== null ? "RECEITA / INVESTIMENTO" : "SEM RECEITA + INVESTIMENTO"}</p></div></div>
        <div className="mt-4 space-y-2 text-[9px]"><div className="flex justify-between"><span className="text-slate-600">Receita acumulada</span><span className="text-slate-300">{hasData ? formatMoney(totalRevenue) : "—"}</span></div><div className="flex justify-between"><span className="text-slate-600">Investimento acumulado</span><span className="text-slate-300">{hasData ? formatMoney(totalSpend) : "—"}</span></div><div className="flex justify-between"><span className="text-slate-600">Conversões</span><span className="text-slate-300">{hasData ? totalConversions : "—"}</span></div></div>
      </article>
    </section>

    <section className="grid gap-3 md:grid-cols-3">
      <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2"><Activity size={14} className="text-red-300"/><p className="font-mono text-[8px] tracking-[.18em] text-red-300">FEED DE CONVERSÃO</p></div><div className="mt-4 h-16 overflow-hidden">{hasData ? <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-full w-full"><polyline fill="none" stroke="#ff1744" strokeWidth="1.5" vectorEffect="non-scaling-stroke" points={conversions.map((v,i)=>{const x=conversions.length>1?(i/(conversions.length-1))*100:50; const max=Math.max(...conversions,1); const y=36-(v/max)*28; return `${x},${y}`;}).join(" ")} /><polyline fill="rgba(255,0,51,.08)" stroke="none" points={`0,40 ${conversions.map((v,i)=>{const x=conversions.length>1?(i/(conversions.length-1))*100:50; const max=Math.max(...conversions,1); const y=36-(v/max)*28; return `${x},${y}`;}).join(" ")} 100,40`} /></svg> : <div className="grid h-full place-items-center border border-dashed border-white/8 text-[8px] text-slate-600">AGUARDANDO EVENTOS</div>}</div></article>
      <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-300"/><p className="font-mono text-[8px] tracking-[.18em] text-amber-200">ATENÇÃO</p></div><p className="mt-4 text-xs leading-5 text-slate-400">{hasData ? "Painel alimentado por registros observados. Alertas específicos aparecem quando uma regra real de operação for acionada." : "Nenhum alerta pode ser inferido sem fonte de dados."}</p></article>
      <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2"><ShieldCheck size={14} className="text-red-300"/><p className="font-mono text-[8px] tracking-[.18em] text-red-300">SEGURANÇA</p></div><p className="mt-4 text-xs leading-5 text-slate-400">Ações externas permanecem protegidas por confirmação, guardrails e auditoria.</p><div className="mt-4 flex items-center gap-2 font-mono text-[8px] text-slate-500"><Zap size={12} className="text-red-300"/> CONTROLE HUMANO</div></article>
    </section>
  </div>;
}
