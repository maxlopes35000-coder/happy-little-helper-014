import { Activity, BrainCircuit, Database, GitBranch, Gauge, Radio, ShieldCheck, Terminal, Zap } from "lucide-react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useMemo } from "react";
import type { LiveMetrics } from "@/lib/ninja-data";
import type { AutomationExecutionRow } from "@/lib/ninja-crud";

type Props = {
  metrics: LiveMetrics | undefined;
  executions: AutomationExecutionRow[];
};

function State({ ok, label }: { ok: boolean; label: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[7px] tracking-[.14em] ${ok ? "border-red-400/20 text-red-200" : "border-white/8 text-slate-600"}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-red-400 shadow-[0_0_8px_rgba(255,0,51,.65)]" : "bg-slate-700"}`} />
    {label}
  </span>;
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <article className={`ninja-cyber-panel rounded-xl p-4 ${className}`}>{children}</article>;
}

export function DenseNinjaAiControlRoom({ metrics, executions }: Props) {
  const hasData = Boolean(metrics?.hasData);
  const pending = executions.filter((item) => item.status === "pending" || item.status === "prepared");
  const finished = executions.filter((item) => item.status === "completed" || item.status === "success");
  const activity = executions.slice(0, 8);
  const moduleStates = useMemo(() => [
    { name: "Dados operacionais", detail: hasData ? `${metrics?.events ?? 0} eventos observados` : "Aguardando fonte observada", ok: hasData },
    { name: "Rastreamento", detail: metrics && metrics.events > 0 ? `${metrics.events} eventos recebidos` : "Sem eventos observados", ok: Boolean(metrics && metrics.events > 0) },
    { name: "Vendas", detail: metrics && metrics.orders > 0 ? `${metrics.orders} pedidos pagos observados` : "Sem pedidos pagos observados", ok: Boolean(metrics && metrics.orders > 0) },
    { name: "Mídia", detail: metrics && metrics.campaigns > 0 ? `${metrics.campaigns} campanhas observadas` : "Sem campanhas observadas", ok: Boolean(metrics && metrics.campaigns > 0) },
    { name: "Provedor de IA", detail: "Nenhum provedor LLM confirmado", ok: false },
  ], [metrics, hasData]);

  return <section className="mt-6 space-y-3">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {[
        ["EVENTOS", metrics ? String(metrics.events) : "—", metrics && metrics.events > 0],
        ["CONVERSÕES", metrics ? String(metrics.trackedConversions) : "—", metrics && metrics.trackedConversions > 0],
        ["CAMPANHAS", metrics ? String(metrics.campaigns) : "—", metrics && metrics.campaigns > 0],
        ["EXECUÇÕES", String(executions.length), executions.length > 0],
        ["FILA", String(pending.length), pending.length > 0],
      ].map(([label, value, active]) => <Panel key={label as string}><div className="flex items-center justify-between"><span className="font-mono text-[8px] tracking-[.18em] text-slate-600">{label}</span><State ok={Boolean(active)} label={active ? "OBSERVADO" : "SEM FONTE"} /></div><p className="mt-3 text-2xl font-semibold text-white">{value}</p></Panel>)}
    </div>

    <div className="grid gap-3 xl:grid-cols-[.78fr_1.42fr_.8fr]">
      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">SAÚDE DOS MÓDULOS</p><h2 className="mt-1 text-sm font-semibold text-white">Estado por evidência</h2></div><ShieldCheck size={16} className="text-red-300" /></div>
        <div className="mt-4 space-y-2">{moduleStates.map((item) => <div key={item.name} className="rounded-lg border border-white/6 bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><p className="text-[10px] text-slate-200">{item.name}</p><span className={item.ok ? "text-red-300" : "text-slate-700"}>●</span></div><p className="mt-1 text-[8px] leading-4 text-slate-600">{item.detail}</p></div>)}</div>
      </Panel>

      <Panel className="min-h-[300px]">
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA AI CORE</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxo de inteligência</h2></div><BrainCircuit size={18} className="text-red-300" /></div>
        <div className="relative mt-5 min-h-[225px] overflow-hidden rounded-xl border border-white/6 bg-[radial-gradient(circle,rgba(255,0,51,.08),transparent_62%)] p-5">
          <div className="absolute inset-x-8 top-1/2 h-px bg-gradient-to-r from-transparent via-red-400/35 to-transparent" />
          <div className="grid h-full grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6 lg:items-center">
            {["Rastreamento", "Dados", "Atribuição", "Inteligência", "IA", "Ação"].map((label, index) => {
              const live = index < 4 ? hasData : false;
              return <div key={label} className="relative z-10 flex flex-col items-center gap-2 text-center"><div className={`grid h-12 w-12 place-items-center rounded-full border ${live ? "border-red-400/40 bg-red-500/[.08] animate-pulse" : "border-white/8 bg-black/40"}`}><span className="font-mono text-[8px] text-slate-500">0{index + 1}</span></div><span className="text-[8px] text-slate-500">{label}</span><span className="font-mono text-[7px] text-slate-700">{live ? "OBSERVADO" : "AGUARDANDO"}</span></div>;
            })}
          </div>
          {!hasData && <div className="absolute inset-x-5 bottom-4 rounded-lg border border-dashed border-white/8 bg-black/60 px-3 py-2 text-center font-mono text-[8px] text-slate-600">O fluxo visual permanece em espera até existir evento observado.</div>}
        </div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">TELEMETRIA</p><h2 className="mt-1 text-sm font-semibold text-white">Indicadores reais</h2></div><Gauge size={16} className="text-red-300" /></div>
        <div className="mt-5 space-y-3">
          {[["Eventos", metrics?.events ?? 0], ["Conversões", metrics?.trackedConversions ?? 0], ["Pedidos", metrics?.orders ?? 0], ["Cliques", metrics?.clicks ?? 0]].map(([label, value]) => <div key={label as string}><div className="flex justify-between text-[9px]"><span className="text-slate-600">{label}</span><span className="text-slate-300">{metrics ? value : "—"}</span></div><div className="mt-1.5 h-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/65" style={{ width: metrics ? `${Math.min(100, Number(value) > 0 ? 100 : 0)}%` : "0%" }} /></div></div>)}
        </div>
        <p className="mt-4 text-[8px] leading-4 text-slate-700">As barras indicam apenas presença de registro, não uma porcentagem de performance.</p>
      </Panel>
    </div>

    <div className="grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">SISTEMA LOG</p><h2 className="mt-1 text-sm font-semibold text-white">Atividade operacional</h2></div><Terminal size={15} className="text-red-300" /></div>
        <div className="mt-4 space-y-2">{activity.length ? activity.map((item) => <div key={item.id} className="grid gap-2 rounded-lg border border-white/6 bg-black/20 p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center"><span className="font-mono text-[8px] text-red-300">{item.status.toUpperCase()}</span><span className="text-[9px] text-slate-400">Evento {item.event_id} · {item.matched ? "condição atendida" : "condição não atendida"}</span><span className="font-mono text-[7px] text-slate-700">{formatDateTimeLocalized(item.created_at)}</span></div>) : <div className="grid min-h-28 place-items-center rounded-lg border border-dashed border-white/8 text-center font-mono text-[8px] text-slate-700">SEM EVENTOS DE EXECUÇÃO OBSERVADOS</div>}</div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">FILA DE EXECUÇÃO</p><h2 className="mt-1 text-sm font-semibold text-white">Próximas ações</h2></div><Zap size={15} className="text-red-300" /></div>
        <div className="mt-4 space-y-2">{pending.length ? pending.slice(0, 6).map((item) => <div key={item.id} className="rounded-lg border border-red-400/10 bg-red-500/[.025] p-3"><div className="flex justify-between"><span className="font-mono text-[8px] text-red-200">{item.status.toUpperCase()}</span><span className="text-[8px] text-slate-700">{item.scheduled_for ? formatDateTimeLocalized(item.scheduled_for) : "SEM HORÁRIO"}</span></div><p className="mt-2 text-[9px] text-slate-500">Workflow {item.workflow_id.slice(0, 8)}… · {Array.isArray(item.actions) ? item.actions.length : 0} ação(ões)</p></div>) : <div className="grid min-h-28 place-items-center rounded-lg border border-dashed border-white/8 text-center font-mono text-[8px] text-slate-700">FILA VAZIA / SEM EXECUÇÕES PENDENTES</div>}</div>
        <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/6 p-3"><p className="font-mono text-[7px] text-slate-700">CONCLUÍDAS</p><p className="mt-1 text-lg text-white">{finished.length}</p></div><div className="rounded-lg border border-white/6 p-3"><p className="font-mono text-[7px] text-slate-700">PENDENTES</p><p className="mt-1 text-lg text-white">{pending.length}</p></div></div>
      </Panel>
    </div>

    <Panel>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex items-center gap-3"><Radio size={15} className="text-red-300"/><div><p className="font-mono text-[8px] text-slate-600">NÚCLEO</p><p className="text-xs text-white">{hasData ? "Recebendo sinais observados" : "Aguardando sinais observados"}</p></div></div>
        <div className="flex items-center gap-3"><GitBranch size={15} className="text-red-300"/><div><p className="font-mono text-[8px] text-slate-600">ORQUESTRAÇÃO</p><p className="text-xs text-white">{executions.length ? "Registros de execução disponíveis" : "Sem registros de execução"}</p></div></div>
        <div className="flex items-center gap-3"><Database size={15} className="text-red-300"/><div><p className="font-mono text-[8px] text-slate-600">IA EXTERNA</p><p className="text-xs text-white">Nenhum provedor confirmado</p></div></div>
      </div>
    </Panel>

    <div className="grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">ATIVIDADE EM TEMPO REAL</p><h2 className="mt-1 text-sm font-semibold text-white">Execuções e condições</h2></div><Activity size={15} className="text-red-300"/></div>
        <div className="mt-4 h-32 rounded-lg border border-white/6 bg-black/20 p-3">{executions.length > 1 ? <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-full w-full"><polyline fill="none" stroke="#ff1744" strokeWidth="1.5" vectorEffect="non-scaling-stroke" points={executions.slice(0,12).reverse().map((item,i)=>`${(i/Math.max(11,executions.slice(0,12).length-1))*100},${34-(i/Math.max(11,executions.slice(0,12).length-1))*18}`).join(" ")} /><polyline fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1" vectorEffect="non-scaling-stroke" points={executions.slice(0,12).reverse().map((item,i)=>`${(i/Math.max(11,executions.slice(0,12).length-1))*100},${30-(item.matched?14:4)}`).join(" ")} /></svg> : <div className="grid h-full place-items-center font-mono text-[8px] text-slate-700">SEM SÉRIE DE EXECUÇÕES OBSERVADA</div>}</div>
        <div className="mt-2 flex gap-4 font-mono text-[7px] text-slate-600"><span className="text-red-300">● EXECUÇÕES</span><span>● CONDIÇÕES ATENDIDAS</span></div>
      </Panel>
      <Panel>
        <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">USO DO MOTOR</p><h2 className="mt-1 text-sm font-semibold text-white">Gauges de telemetria</h2></div><Gauge size={15} className="text-red-300"/></div>
        <div className="mt-5 grid grid-cols-2 gap-3">{[["LATÊNCIA API","—"],["FILA","—"]].map(([label,value])=><div key={label} className="grid place-items-center"><div className="grid h-20 w-20 place-items-center rounded-full border-[6px] border-white/6 border-t-red-500/55"><div className="text-center"><p className="text-sm font-semibold text-white">{value}</p><p className="font-mono text-[6px] text-slate-700">{label}</p></div></div><p className="mt-2 text-[7px] text-slate-700">SEM TELEMETRIA</p></div>)}</div>
      </Panel>
    </div>

    <Panel>
      <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">SAÚDE DO SISTEMA</p><h2 className="mt-1 text-sm font-semibold text-white">Dependências operacionais</h2></div><ShieldCheck size={15} className="text-red-300"/></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{[["Pipeline de dados",hasData],["Webhooks",false],["Integrações",false],["Segurança",false],["Execuções",executions.length>0]].map(([label,ok])=><div key={label as string} className="rounded-lg border border-white/7 bg-black/20 p-3"><div className="flex items-center justify-between"><span className="text-[9px] text-slate-300">{label}</span><span className={ok?"text-red-300":"text-slate-700"}>●</span></div><p className="mt-1 font-mono text-[7px] text-slate-700">{ok?"EVIDÊNCIA DISPONÍVEL":"SEM EVIDÊNCIA"}</p></div>)}</div>
    </Panel>

    <div className="flex flex-wrap items-center gap-2 font-mono text-[8px] text-slate-700"><Activity size={12}/> Dados observados: {hasData ? "SIM" : "NÃO"} · Execuções persistidas: {executions.length} · Ações externas: sempre sujeitas a confirmação e guardrails.</div>
  </section>;
}
