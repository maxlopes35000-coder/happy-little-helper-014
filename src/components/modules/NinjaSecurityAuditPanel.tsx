import { useEffect,useMemo,useState } from "react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { supabase } from "@/integrations/supabase/client";
type Audit={id:string;action:string;target_type:string|null;target_id:string|null;created_at:string;metadata:Record<string,unknown>};
type Fraud={id:string;reason_code:string;severity:string;status:string;created_at:string;evidence:Record<string,unknown>};
export function NinjaSecurityAuditPanel(){
 const [audit,setAudit]=useState<Audit[]>([]); const [fraud,setFraud]=useState<Fraud[]>([]); const [q,setQ]=useState("");
 useEffect(()=>{void (async()=>{const a=await supabase.from("ninja_security_audit" as never).select("id,action,target_type,target_id,created_at,metadata").order("created_at",{ascending:false}).limit(100);const f=await supabase.from("ninja_fraud_alerts" as never).select("id,reason_code,severity,status,created_at,evidence").order("created_at",{ascending:false}).limit(50);setAudit((a.data??[]) as unknown as Audit[]);setFraud((f.data??[]) as unknown as Fraud[])})()},[]);
 const filtered=useMemo(()=>audit.filter(x=>!q||`${x.action} ${x.target_type??""} ${x.target_id??""}`.toLowerCase().includes(q.toLowerCase())),[audit,q]);
 return <section className="ninja-cyber-panel mt-3 rounded-xl p-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">AUDITORIA CENTRAL · MÓDULO 54</p><h2 className="text-sm font-semibold text-white">Ações críticas e alertas de fraude</h2></div><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Pesquisar ação…" className="rounded border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none"/></div>
  <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_.6fr]"><div className="space-y-2">{filtered.length===0?<p className="text-xs text-slate-500">SEM EVIDÊNCIA: nenhum registro encontrado.</p>:filtered.map(x=><div key={x.id} className="rounded border border-white/10 p-3"><div className="flex justify-between gap-2"><span className="text-xs text-slate-200">{x.action}</span><span className="text-[10px] text-slate-500">{formatDateTimeLocalized(x.created_at)}</span></div><p className="mt-1 text-[10px] text-slate-500">{x.target_type??"evento"} · {x.target_id??"sem alvo"}</p></div>)}</div>
   <div className="space-y-2">{fraud.length===0?<p className="text-xs text-slate-500">SEM ALERTAS DE FRAUDE OBSERVADOS.</p>:fraud.map(x=><div key={x.id} className="rounded border border-amber-500/20 bg-amber-500/5 p-3"><p className="text-xs text-amber-100">{x.reason_code}</p><p className="mt-1 text-[10px] text-slate-500">{x.severity} · {x.status} · revisão humana obrigatória</p></div>)}</div>
  </div>
 </section>;
}