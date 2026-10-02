import { Workflow } from "lucide-react";
import type { AutomationExecutionRow, AutomationWorkflowRow } from "@/lib/ninja-crud";

export function AutomationHubPanel({ workflows, executions }: { workflows: AutomationWorkflowRow[]; executions: AutomationExecutionRow[] }) {
  const active = workflows.filter((w)=>w.enabled).length;
  const completed = executions.filter((e)=>e.status==="completed" || e.status==="success").length;
  const successRate = executions.length ? Math.round((completed / executions.length) * 100) : null;
  return <section className="mt-4 ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">HUB DE AUTOMAÇÃO</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxos em operação</h2></div><Workflow size={16} className="text-red-300"/></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["FLUXOS ATIVOS",String(active)],["EXECUÇÕES",String(executions.length)],["TAXA DE SUCESSO",successRate===null?"—":successRate+"%"],["HORAS ECONOMIZADAS","—"]].map(([label,value])=><div key={label} className="rounded-lg border border-white/7 bg-black/20 p-3"><p className="font-mono text-[7px] text-slate-600">{label}</p><p className="mt-2 text-xl text-white">{value}</p><p className="mt-1 text-[7px] text-slate-700">{label==="HORAS ECONOMIZADAS"?"SEM TELEMETRIA OBSERVADA":executions.length?"OBSERVADO":"SEM REGISTROS"}</p></div>)}
    </div>
    <div className="mt-4 grid gap-2 md:grid-cols-2">{workflows.length ? workflows.slice(0,6).map((w)=><div key={w.id} className="rounded-lg border border-white/7 bg-black/15 p-3"><div className="flex items-center justify-between"><span className="text-[9px] text-slate-300">{w.name}</span><span className="font-mono text-[7px] text-red-300">{w.enabled?"ATIVA":"PAUSADA"}</span></div><div className="mt-2 h-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/60" style={{width:w.enabled?"100%":"0%"}}/></div></div>) : <div className="md:col-span-2 grid min-h-24 place-items-center rounded-lg border border-dashed border-white/8 font-mono text-[8px] text-slate-700">NENHUMA AUTOMAÇÃO PERSISTIDA</div>}</div>
    <p className="mt-3 text-[8px] text-slate-700">Um sistema, várias automações — execução externa continua sujeita a confirmação e guardrails.</p>
  </section>;
}
