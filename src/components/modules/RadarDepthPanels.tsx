import { Activity, Globe2, Radar, ShieldCheck } from "lucide-react";
import type { MarketOpportunity } from "@/services/ninja-market-opportunity";
import { RADAR_MARKET_COVERAGE } from "@/services/ninja-market-opportunity";

export function RadarDepthPanels({ opportunities }: { opportunities: MarketOpportunity[] }) {
  const observed = opportunities.filter((item) => item.evidenceStatus === "observed");
  const labels = observed.slice(0, 5);

  return <section className="mt-6 space-y-3">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ["TERRITÓRIOS CONFIGURADOS", String(RADAR_MARKET_COVERAGE.length), "COBERTURA DE CONFIGURAÇÃO"],
        ["SINAIS ATIVOS", String(observed.length), observed.length ? "OBSERVADO" : "AGUARDANDO FONTE"],
        ["MERCADOS COM EVIDÊNCIA", String(new Set(observed.map((item) => item.countryCode)).size), observed.length ? "OBSERVADO" : "SEM EVIDÊNCIA"],
        ["UPTIME DO RADAR", "—", "SEM TELEMETRIA DE SERVIDOR"],
      ].map(([label, value, state]) => <article key={label} className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center justify-between"><span className="font-mono text-[8px] tracking-[.16em] text-slate-600">{label}</span><span className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(255,0,51,.7)]" /></div><p className="mt-3 text-xl font-semibold text-white">{value}</p><p className="mt-1 text-[8px] text-slate-600">{state}</p></article>)}
    </div>

    <div className="grid gap-3 xl:grid-cols-[1fr_.7fr_.9fr]">
      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">MERCADOS MAIS ATIVOS</p><h2 className="mt-1 text-sm font-semibold text-white">Sinais por território</h2></div><Globe2 size={15} className="text-red-300" /></div>
        <div className="mt-4 space-y-2">{labels.length ? labels.map((item, index) => <div key={item.id} className="rounded-lg border border-white/6 bg-white/[.02] p-3"><div className="flex justify-between text-[9px]"><span className="text-slate-300">{index + 1}. {item.countryCode} · {item.region}</span><span className="text-red-300">{item.heat.replace("_", " ").toUpperCase()}</span></div><div className="mt-2 h-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/70" style={{ width: ({ low: 25, medium: 50, high: 75, very_high: 100 } as Record<string, number>)[item.heat] + "%" }} /></div></div>) : <div className="grid min-h-40 place-items-center rounded-lg border border-dashed border-white/8 p-5 text-center"><div><Radar size={18} className="mx-auto text-slate-700"/><p className="mt-3 text-xs text-slate-500">Nenhum mercado pode ser ranqueado ainda.</p><p className="mt-1 text-[9px] text-slate-700">O ranking operacional exige evidência OBSERVADA.</p></div></div>}</div>
      </article>

      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">COMPOSIÇÃO</p><h2 className="mt-1 text-sm font-semibold text-white">Categorias de oportunidade</h2></div><ShieldCheck size={15} className="text-red-300" /></div>
        <div className="mx-auto mt-5 grid h-36 w-36 place-items-center rounded-full border-8 border-white/5 border-t-red-500/60 border-r-red-500/20"><div className="text-center"><p className="text-2xl font-semibold text-white">{observed.length ? observed.length : "—"}</p><p className="font-mono text-[8px] text-slate-600">{observed.length ? "SINAIS" : "SEM DADOS"}</p></div></div>
        <p className="mt-4 text-center text-[9px] leading-4 text-slate-600">Sem sinais observados, nenhuma categoria é preenchida visualmente.</p>
      </article>

      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">ATIVIDADE</p><h2 className="mt-1 text-sm font-semibold text-white">Volume de sinais</h2></div><Activity size={15} className="text-red-300" /></div>
        <div className="mt-5 grid min-h-36 place-items-center rounded-lg border border-dashed border-white/8 bg-black/20 p-4"><div className="text-center"><Activity size={18} className="mx-auto text-slate-700"/><p className="mt-2 text-[9px] text-slate-600">SEM SÉRIE HISTÓRICA OBSERVADA</p><p className="mt-1 max-w-[220px] text-[8px] leading-4 text-slate-700">O histórico só aparece quando uma fonte de mercado entregar eventos datados.</p></div></div>
      </article>
    </div>
  </section>;
}
