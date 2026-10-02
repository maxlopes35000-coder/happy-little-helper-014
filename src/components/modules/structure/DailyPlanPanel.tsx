import { ListChecks } from "lucide-react";
import type { LiveMetrics } from "@/lib/ninja-data";

export function DailyPlanPanel({ metrics }: { metrics?: LiveMetrics }) {
  const items = metrics?.hasData
    ? [
        { label: metrics.trackedConversions === 0 ? "Verificar rastreamento de conversões" : "Revisar conversões observadas", state: metrics.trackedConversions === 0 ? "ALTA" : "NORMAL" },
        { label: metrics.campaigns === 0 ? "Conectar ou sincronizar mídia" : "Revisar campanhas observadas", state: metrics.campaigns === 0 ? "ALTA" : "NORMAL" },
        { label: metrics.orders === 0 ? "Validar fluxo de compra" : "Revisar pedidos pagos", state: metrics.orders === 0 ? "MÉDIA" : "NORMAL" },
      ]
    : [
        { label: "Conectar uma fonte de dados", state: "ALTA" },
        { label: "Validar rastreamento", state: "MÉDIA" },
        { label: "Revisar operação de vendas", state: "MÉDIA" },
      ];
  return <section className="ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">PLANO DO DIA</p><h2 className="mt-1 text-sm font-semibold text-white">Foco de hoje</h2></div><ListChecks size={16} className="text-red-300"/></div>
    <div className="mt-4 grid gap-2 md:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-2">{items.map((item,index)=><div key={item.label} className="flex items-center gap-3 rounded-lg border border-white/7 bg-black/20 p-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-red-400/20 font-mono text-[8px] text-red-300">0{index+1}</span><span className="flex-1 text-[9px] text-slate-300">{item.label}</span><span className={item.state==="ALTA"?"font-mono text-[7px] text-amber-300":"font-mono text-[7px] text-slate-600"}>{item.state}</span></div>)}</div>
      <div className="rounded-lg border border-white/7 bg-black/15 p-3"><p className="font-mono text-[7px] text-slate-600">CAPTURA RÁPIDA</p><div className="mt-3 grid grid-cols-3 gap-2">{[["Campanha","/campaigns"],["Nota","/reports"],["Automação","/automation"]].map(([label,to])=><a key={label} href={to} className="rounded-lg border border-red-400/10 bg-red-500/[.03] p-3 text-center text-[8px] text-slate-400 hover:border-red-400/25">{label}</a>)}</div><p className="mt-4 text-[8px] leading-4 text-slate-700">Prioridades derivadas somente do estado observado do projeto.</p></div>
    </div>
  </section>;
}
