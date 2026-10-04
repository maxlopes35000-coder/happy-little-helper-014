import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { useLeads } from "../lib/ninja-crud";

export const Route=createFileRoute("/funnels")({component:FunnelsPage});
const stages=[["new","LEAD"],["qualified","QUALIFICADO"],["proposal","CHECKOUT / PROPOSTA"],["won","COMPRADO"],["lost","PERDIDO"]] as const;
function FunnelsPage(){
 const {data:project}=useCurrentProject(); const leads=useLeads(project?.projectId); const rows=leads.data??[];
 return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
  <PageHeader eyebrow="NINJA FUNNELS" title="Funil real de contatos" description="Cada etapa é derivada do estágio persistido do contato. Nenhum contato de demonstração é inserido."/>
  <section className="mt-6 grid gap-3 md:grid-cols-5">{stages.map(([id,label])=><article key={id} className="ninja-metric-panel rounded-2xl p-4"><p className="text-[10px] tracking-[.14em] text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold text-white">{rows.filter(r=>r.stage===id).length}</p><p className="mt-2 text-[10px] text-cyan-300">{leads.isLoading?"AGUARDANDO":"OBSERVADO"}</p></article>)}</section>
  <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5"><div className="flex items-center justify-between"><div><p className="ninja-section-label">ETAPAS REAIS</p><h2 className="mt-2 text-xl font-semibold text-white">Posição atual de cada contato</h2></div><span className="font-mono text-[10px] text-slate-500">{rows.length} CONTATOS OBSERVADOS</span></div>
   {!rows.length&&!leads.isLoading?<p className="mt-5 rounded-xl border border-white/10 p-6 text-sm text-slate-500">Nenhum contato persistido ainda. O funil permanece vazio em vez de criar dados de exemplo.</p>:<div className="mt-5 grid gap-3">{rows.map(r=><div key={r.id} className="grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 md:grid-cols-[1fr_190px_120px]"><div><p className="text-sm font-medium text-white">{r.name}</p><p className="text-xs text-slate-500">{r.email??"Sem e-mail"}{r.source?" · "+r.source:""}</p></div><span className="text-xs text-cyan-300">{stages.find(([id])=>id===r.stage)?.[1]??r.stage}</span><span className="text-xs text-slate-400">PONTUAÇÃO {r.score}/100</span></div>)}</div>}
  </section>
 </main></AppShell>;
}