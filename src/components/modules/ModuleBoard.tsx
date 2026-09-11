import { useState } from "react";
import { CheckCircle2, CircleAlert, Play, Plus, RefreshCw } from "lucide-react";

export type BoardItem={name:string;detail:string;status:"ready"|"pending"|"blocked"};
export function ModuleBoard({items,actionLabel="Configure"}:{items:BoardItem[];actionLabel?:string}){
 const [configured,setConfigured]=useState<string[]>([]);
 const [busy,setBusy]=useState(false);
 const toggle=(name:string)=>{setBusy(true);setTimeout(()=>{setConfigured(v=>v.includes(name)?v.filter(x=>x!==name):[...v,name]);setBusy(false)},250)};
 return <div className="space-y-4">
  {items.map(item=>{const active=configured.includes(item.name);return <div key={item.name} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/30 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><div className={active?"text-emerald-300":"text-red-300"}>{active?<CheckCircle2 size={20}/>:item.status==="blocked"?<CircleAlert size={20}/>:<RefreshCw size={20}/>}</div><div><h3 className="font-medium text-white">{item.name}</h3><p className="mt-1 text-sm text-slate-400">{item.detail}</p><p className="mt-2 text-[11px] uppercase tracking-[.12em] text-slate-500">{active?"configured locally":item.status}</p></div></div><button disabled={busy||item.status==="blocked"} onClick={()=>toggle(item.name)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 disabled:opacity-40"><Plus size={14}/>{active?"Configured":actionLabel}</button></div>})}
 </div>
}
export function RunPanel({title,description}:{title:string;description:string}){const [running,setRunning]=useState(false);const [message,setMessage]=useState("Ready");return <div className="rounded-xl border border-red-400/15 bg-gradient-to-br from-red-500/[.07] to-black/30 p-6"><h3 className="font-semibold text-white">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{description}</p><div className="mt-5 flex items-center gap-3"><button onClick={()=>{setRunning(true);setMessage("Processing…");setTimeout(()=>{setRunning(false);setMessage("Completed locally — no external data was changed.")},500)}} disabled={running} className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Play size={15}/>{running?"Running":"Run check"}</button><span className="text-xs text-slate-500">{message}</span></div></div>
}
