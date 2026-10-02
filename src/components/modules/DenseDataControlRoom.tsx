import { Activity, Database, GitBranch, Radio, ShieldCheck } from "lucide-react";
import type { LiveMetrics } from "@/lib/ninja-data";

export function DenseDataControlRoom({ metrics }: { metrics: LiveMetrics | undefined }) {
  const hasData = Boolean(metrics?.hasData);
  const stages = [
    ["INGESTÃO", hasData, metrics ? `${metrics.events} eventos observados` : "Aguardando fonte"],
    ["VALIDAÇÃO", hasData, hasData ? "Registros disponíveis para leitura" : "Sem registros para validar"],
    ["NORMALIZAÇÃO", hasData, hasData ? "Métricas canônicas calculadas" : "Aguardando dados"],
    ["ATRIBUIÇÃO", Boolean(metrics && (metrics.clicks > 0 || metrics.trackedConversions > 0)), metrics && metrics.clicks > 0 ? `${metrics.clicks} cliques observados` : "Sem sinal de atribuição"],
    ["DECISÃO", hasData, hasData ? "Dados prontos para módulos operacionais" : "Aguardando evidência"],
  ];

  return <section className="mt-6 space-y-3">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ["EVENTOS", metrics ? metrics.events : "—"],
        ["CONVERSÕES", metrics ? metrics.trackedConversions : "—"],
        ["CLIQUES", metrics ? metrics.clicks : "—"],
        ["PEDIDOS", metrics ? metrics.orders : "—"],
      ].map(([label, value]) => <article key={label as string} className="ninja-cyber-panel rounded-xl p-4"><p className="font-mono text-[8px] tracking-[.18em] text-slate-600">{label}</p><p className="mt-3 text-2xl font-semibold text-white">{value}</p><p className="mt-1 text-[8px] text-slate-700">{metrics ? "OBSERVADO" : "SEM FONTE"}</p></article>)}
    </div>

    <div className="grid gap-3 xl:grid-cols-[1.5fr_.8fr]">
      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">PIPELINE NINJA DATA</p><h2 className="mt-1 text-sm font-semibold text-white">Fonte → decisão</h2></div><GitBranch size={16} className="text-red-300"/></div>
        <div className="mt-6 grid gap-2 md:grid-cols-5">{stages.map(([label, ok, detail], index) => <div key={label as string} className="relative"><div className={`rounded-lg border p-3 ${ok ? "border-red-400/20 bg-red-500/[.035]" : "border-white/7 bg-black/20"}`}><div className="flex items-center justify-between"><span className="font-mono text-[8px] text-slate-500">{String(index + 1).padStart(2, "0")}</span><span className={ok ? "text-red-300" : "text-slate-700"}>●</span></div><p className="mt-3 text-[9px] font-medium text-slate-200">{label}</p><p className="mt-1 text-[8px] leading-4 text-slate-700">{detail}</p></div>{index < stages.length - 1 && <span className="pointer-events-none absolute -right-1.5 top-1/2 hidden h-px w-3 bg-red-400/20 md:block"/>}</div>)}</div>
      </article>

      <article className="ninja-cyber-panel rounded-xl p-4">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">QUALIDADE</p><h2 className="mt-1 text-sm font-semibold text-white">Estado da fonte</h2></div><ShieldCheck size={16} className="text-red-300"/></div>
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3"><Database size={15} className="text-red-300"/><div><p className="text-xs text-white">{hasData ? "Banco com registros" : "Banco sem registros observados"}</p><p className="text-[8px] text-slate-700">{hasData ? "Leitura permitida pelo projeto atual" : "Nenhum dado pode ser inferido"}</p></div></div>
          <div className="flex items-center gap-3"><Radio size={15} className="text-red-300"/><div><p className="text-xs text-white">{metrics && metrics.events > 0 ? "Tracking recebendo eventos" : "Tracking sem eventos"}</p><p className="text-[8px] text-slate-700">Estado baseado no contador observado</p></div></div>
          <div className="flex items-center gap-3"><Activity size={15} className="text-red-300"/><div><p className="text-xs text-white">{metrics && metrics.campaigns > 0 ? `${metrics.campaigns} campanhas observadas` : "Sem campanhas observadas"}</p><p className="text-[8px] text-slate-700">Nenhum provider externo é simulado</p></div></div>
        </div>
      </article>
    </div>
  </section>;
}
