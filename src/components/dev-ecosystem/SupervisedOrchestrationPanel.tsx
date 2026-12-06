import {useEffect,useMemo,useState} from "react";
import {ClipboardCheck,Plus,ShieldCheck} from "lucide-react";
import {EcoPanel} from "@/components/dev-ecosystem/EcoParts";
import {AGENT_ROLES} from "@/services/developer-ecosystem";
import {EMPTY_ORCHESTRATION_STATE,ORCHESTRATION_STORAGE_KEY,addOrchestrationStep,approveOrchestrationTask,blockOrchestrationTask,completeOrchestrationTask,createOrchestrationTask,parseOrchestrationState,startOrchestrationTask,submitOrchestrationForApproval,toggleOrchestrationStep,upsertOrchestrationTask,type OrchestrationState,type OrchestrationTask} from "@/services/supervised-orchestration";
const LABEL={rascunho:"Rascunho",aguardando_aprovacao:"Aguardando aprovação",aprovada:"Aprovada",em_execucao:"Em andamento manual",concluida:"Concluída manualmente",bloqueada:"Bloqueada"} as const;
export function SupervisedOrchestrationPanel(){
 const [state,setState]=useState<OrchestrationState>(EMPTY_ORCHESTRATION_STATE),[ready,setReady]=useState(false);
 const [title,setTitle]=useState(""),[objective,setObjective]=useState(""),[role,setRole]=useState("arquiteto"),[firstStep,setFirstStep]=useState("");
 const [stepDrafts,setStepDrafts]=useState<Record<string,string>>({});
 useEffect(()=>{try{setState(parseOrchestrationState(window.localStorage.getItem(ORCHESTRATION_STORAGE_KEY)));}catch{setState(EMPTY_ORCHESTRATION_STATE);}setReady(true);},[]);
 useEffect(()=>{if(ready){try{window.localStorage.setItem(ORCHESTRATION_STORAGE_KEY,JSON.stringify(state));}catch{/* não alegar persistência quando o navegador bloqueia armazenamento */}}},[state,ready]);
 const ordered=useMemo(()=>state.tasks,[state.tasks]);
 const save=(task:OrchestrationTask)=>setState(current=>upsertOrchestrationTask(current,task));
 const create=()=>{const id=typeof crypto!=="undefined"&&"randomUUID" in crypto?crypto.randomUUID():"task-"+Date.now();const task=createOrchestrationTask({id,title,objective,role,firstStep});if(!task)return;save(task);setTitle("");setObjective("");setFirstStep("");};
 const act=(task:OrchestrationTask,fn:(t:OrchestrationTask)=>OrchestrationTask)=>save(fn(task));
 return <EcoPanel title="Orquestração supervisionada · planejamento e aprovação" icon={<ShieldCheck size={16}/>}>
  <div className="grid gap-4">
   <div className="rounded-xl border border-white/10 bg-[#050508] p-3">
    <p className="mb-2 text-sm font-semibold text-white">Nova tarefa</p>
    <div className="grid gap-2">
     <input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder="Título da tarefa" className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"/>
     <textarea value={objective} onChange={e=>setObjective(e.target.value)} maxLength={600} placeholder="Objetivo e resultado esperado" rows={2} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"/>
     <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <select value={role} onChange={e=>setRole(e.target.value)} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white">{AGENT_ROLES.map(r=><option key={r.id} value={r.id}>{r.name} (papel sugerido)</option>)}</select>
      <input value={firstStep} onChange={e=>setFirstStep(e.target.value)} maxLength={180} placeholder="Primeira etapa obrigatória" className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"/>
      <button type="button" onClick={create} disabled={!title.trim()||!objective.trim()||!firstStep.trim()} className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"><Plus size={14}/>Criar rascunho</button>
     </div>
    </div>
   </div>
   <p className="text-[11px] text-amber-200/80">Modo de planejamento local. Papéis são sugestões, não agentes conectados. Aprovar ou iniciar registra uma decisão manual; esta tela não executa código, não chama agentes, não cria branches nem altera dados externos.</p>
   {!ready&&<p className="text-xs text-slate-400">Carregando tarefas locais…</p>}
   {ready&&ordered.length===0&&<p className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-slate-400">Nenhuma tarefa planejada ainda.</p>}
   {ordered.map(task=><article key={task.id} className="rounded-xl border border-white/10 bg-[#050508] p-3">
    <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="text-sm font-semibold text-white">{task.title}</h3><p className="mt-1 text-xs text-slate-400">{task.objective}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">Papel sugerido: {AGENT_ROLES.find(r=>r.id===task.role)?.name??task.role}</p></div><span className="rounded-full border border-white/15 px-2 py-1 text-[10px] text-slate-300">{LABEL[task.status]}</span></div>
    <ul className="mt-3 grid gap-2">{task.steps.map(step=><li key={step.id} className="flex items-start gap-2 text-xs text-slate-300"><input type="checkbox" checked={step.done} disabled={task.status!=="em_execucao"} onChange={()=>act(task,t=>toggleOrchestrationStep(t,step.id))}/><span>{step.title}</span></li>)}</ul>
    {task.status==="rascunho"&&<div className="mt-3 flex flex-wrap gap-2"><input value={stepDrafts[task.id]??""} onChange={e=>setStepDrafts(v=>({...v,[task.id]:e.target.value}))} placeholder="Adicionar etapa" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white"/><button type="button" onClick={()=>{act(task,t=>addOrchestrationStep(t,task.id+"-"+Date.now(),stepDrafts[task.id]??""));setStepDrafts(v=>({...v,[task.id]:""}));}} disabled={!(stepDrafts[task.id]??"").trim()} className="rounded-lg border border-white/15 px-2 py-1.5 text-xs text-slate-200 disabled:opacity-40">Adicionar</button><button type="button" onClick={()=>act(task,submitOrchestrationForApproval)} className="rounded-lg border border-amber-400/30 px-2 py-1.5 text-xs text-amber-200">Solicitar aprovação</button></div>}
    {task.status==="aguardando_aprovacao"&&<button type="button" onClick={()=>act(task,approveOrchestrationTask)} className="mt-3 rounded-lg border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-200">Aprovar plano</button>}
    {task.status==="aprovada"&&<button type="button" onClick={()=>act(task,startOrchestrationTask)} className="mt-3 rounded-lg border border-sky-400/30 px-3 py-1.5 text-xs text-sky-200">Iniciar acompanhamento manual</button>}
    {task.status==="em_execucao"&&<button type="button" onClick={()=>act(task,completeOrchestrationTask)} disabled={!task.steps.every(s=>s.done)} className="mt-3 rounded-lg border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-200 disabled:opacity-40">Concluir acompanhamento</button>}
    {task.status!=="concluida"&&task.status!=="bloqueada"&&<button type="button" onClick={()=>{const reason=window.prompt("Motivo do bloqueio");if(reason)act(task,t=>blockOrchestrationTask(t,reason));}} className="ml-2 mt-3 rounded-lg border border-red-400/20 px-3 py-1.5 text-xs text-red-200">Bloquear</button>}
    <details className="mt-3"><summary className="cursor-pointer text-[11px] text-slate-500"><ClipboardCheck size={12} className="mr-1 inline"/>Histórico de decisões ({task.history.length})</summary><ol className="mt-2 grid gap-1">{task.history.map((event,i)=><li key={i} className="text-[11px] text-slate-500">{new Date(event.at).toLocaleString("pt-BR")} · {event.action} — {event.detail}</li>)}</ol></details>
   </article>)}
  </div>
 </EcoPanel>;
}