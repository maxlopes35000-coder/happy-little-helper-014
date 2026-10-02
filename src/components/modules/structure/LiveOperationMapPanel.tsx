import { Globe2, Map, Radio } from "lucide-react";
import type { CampaignRow } from "@/lib/ninja-crud";

export function LiveOperationMapPanel({ campaigns }: { campaigns: CampaignRow[] }) {
  return <section className="ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">OPERAÇÃO AO VIVO</p><h2 className="mt-1 text-sm font-semibold text-white">Mapa de atividade</h2></div><Map size={16} className="text-red-300"/></div>
    <div className="mt-4 grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
      <div className="relative min-h-56 overflow-hidden rounded-xl border border-white/7 bg-[radial-gradient(circle_at_center,rgba(255,0,51,.08),transparent_58%)]">
        <div className="absolute inset-6 rounded-full border border-red-400/10"/><div className="absolute inset-12 rounded-full border border-red-400/10"/><div className="absolute left-1/2 top-1/2 h-px w-[70%] -translate-x-1/2 bg-red-400/10"/><div className="absolute left-1/2 top-1/2 h-[70%] w-px -translate-y-1/2 bg-red-400/10"/>
        {campaigns.length ? <div className="absolute inset-0 grid place-items-center text-center"><Radio size={20} className="mx-auto text-red-300"/><p className="mt-2 text-[9px] text-slate-500">Campanhas observadas: {campaigns.length}</p><p className="mt-1 text-[7px] text-slate-700">Geolocalização de atividade ainda não está presente nos registros.</p></div> : <div className="absolute inset-0 grid place-items-center text-center"><Globe2 size={20} className="mx-auto text-slate-700"/><p className="mt-2 text-[9px] text-slate-600">SEM ATIVIDADE GEOGRÁFICA OBSERVADA</p></div>}
      </div>
      <div className="space-y-2"><div className="rounded-lg border border-white/7 p-3"><p className="font-mono text-[7px] text-slate-600">AGENDA DE HOJE</p><p className="mt-2 text-xs text-slate-500">Sem agenda operacional persistida disponível.</p></div><div className="rounded-lg border border-white/7 p-3"><p className="font-mono text-[7px] text-slate-600">ALERTAS RECENTES</p><p className="mt-2 text-xs text-slate-500">Sem evento de alerta carregado neste painel.</p></div></div>
    </div>
  </section>;
}
