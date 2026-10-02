import { Activity, ArrowRight, Globe2, GitBranch, ListChecks, Map, Radio, ShieldCheck, Workflow } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { LiveMetrics } from "@/lib/ninja-data";
import type { AutomationExecutionRow, AutomationWorkflowRow, CampaignRow } from "@/lib/ninja-crud";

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

export function PlatformStatusPanel({ organizationId }: { organizationId?: string }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => { let active = true; (async () => { const { data: userData } = await supabase.auth.getUser(); if (!userData.user || !organizationId) { if (active) setAllowed(false); return; } const { data } = await supabase.from("organization_members").select("role").eq("organization_id", organizationId).eq("user_id", userData.user.id).maybeSingle(); if (active) setAllowed(Boolean(data && ["Owner","Admin"].includes(String(data.role)))); })(); return () => { active = false; }; }, [organizationId]);
  if (allowed !== true) return null;
  return <section className="ninja-cyber-panel rounded-xl p-4">
    <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">ZONA AVANÇADA</p><h2 className="mt-1 text-sm font-semibold text-white">Status da plataforma</h2></div><ShieldCheck size={16} className="text-red-300"/></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{[["REQUISIÇÕES/S","—","TELEMETRIA NÃO INSTRUMENTADA"],["TAXA DE ERRO","—","SEM FONTE"],["LATÊNCIA","—","SEM FONTE"],["DISPONIBILIDADE","—","SEM FONTE"]].map(([label,value,state])=><div key={label} className="rounded-lg border border-white/7 bg-black/20 p-3"><p className="font-mono text-[7px] text-slate-600">{label}</p><p className="mt-2 text-xl text-white">{value}</p><p className="mt-1 text-[7px] text-slate-700">{state}</p></div>)}</div>
    <div className="mt-4 rounded-lg border border-dashed border-white/8 bg-black/15 p-3 text-[8px] leading-4 text-slate-600">Este painel não fabrica telemetria. Quando a instrumentação do próprio sistema fornecer esses sinais, os valores poderão ser exibidos aqui.</div>
  </section>;
}
