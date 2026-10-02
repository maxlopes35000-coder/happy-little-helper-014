import { ArrowRight, GitBranch } from "lucide-react";
import type { LiveMetrics } from "@/lib/ninja-data";

export function FunnelAttributionPanel({ metrics }: { metrics?: LiveMetrics }) {
  const stages = [["VISITAS", metrics?.pageViews ?? null],["CONVERSÕES", metrics?.trackedConversions ?? null],["PEDIDOS", metrics?.orders ?? null]];
  const observed = stages.every(([,v])=>v!==null);
  const max = Math.max(1,...stages.map(([,v])=>Number(v??0)));
  return <section className="ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">FUNIL / ATRIBUIÇÃO</p><h2 className="mt-1 text-sm font-semibold text-white">Jornada observada</h2></div><GitBranch size={16} className="text-red-300"/></div>
    <div className="mt-5 grid gap-3 md:grid-cols-3">{stages.map(([label,value],i)=><div key={label} className="relative rounded-lg border border-white/7 bg-black/20 p-4"><p className="font-mono text-[7px] text-slate-600">{label}</p><p className="mt-2 text-2xl font-semibold text-white">{observed?value:"—"}</p><div className="mt-3 h-2 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/60" style={{width:observed?Math.max(4,Number(value)/max*100)+"%":"0%"}}/></div>{i<2&&<ArrowRight className="absolute -right-3 top-1/2 hidden text-red-400/30 md:block" size={14}/>}</div>)}</div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-lg border border-white/7 p-3"><p className="font-mono text-[7px] text-slate-600">QUEDA ENTRE ETAPAS</p><p className="mt-2 text-lg text-white">{metrics?.pageViews && metrics.pageViews>0 ? (100-(metrics.trackedConversions/metrics.pageViews*100)).toFixed(2)+"%" : "—"}</p></div><div className="rounded-lg border border-white/7 p-3"><p className="font-mono text-[7px] text-slate-600">ROI / ROAS</p><p className="mt-2 text-lg text-white">{metrics && metrics.spendCents>0 && metrics.netRevenueCents>=0 ? (metrics.netRevenueCents/metrics.spendCents).toFixed(2)+"x" : "—"}</p></div></div>
  </section>;
}
