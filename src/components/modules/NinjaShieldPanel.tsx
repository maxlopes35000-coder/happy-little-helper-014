import { useEffect,useState } from "react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { supabase } from "@/integrations/supabase/client";
import { ShieldAlert, MonitorSmartphone } from "lucide-react";

type Session={id:string;created_at:string;updated_at:string;not_after:string|null;user_agent:string|null;ip:string|null;tag:string|null};
export function NinjaShieldPanel(){
 const [sessions,setSessions]=useState<Session[]>([]); const [loading,setLoading]=useState(true); const [message,setMessage]=useState("");
 async function load(){setLoading(true);try{const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token)return;const r=await fetch("/api/v1/security/sessions",{headers:{Authorization:`Bearer ${token}`}});if(!r.ok){setSessions([]);setMessage("NÃO VERIFICADO: não foi possível ler as sessões agora.");return;}const body=await r.json() as {sessions?:Session[]};setSessions(Array.isArray(body.sessions)?body.sessions:[]);}catch{setMessage("NÃO VERIFICADO: não foi possível ler as sessões agora.");}finally{setLoading(false);}}
 async function revoke(id:string){const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token)return;const r=await fetch(`/api/v1/security/sessions/${encodeURIComponent(id)}/revoke`,{method:"POST",headers:{Authorization:`Bearer ${token}`}});setMessage(r.ok?"Sessão encerrada.":"Não foi possível encerrar.");await load();}
 useEffect(()=>{void load()},[]);
 return <section className="ninja-cyber-panel mt-3 rounded-xl p-5">
  <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA SHIELD</p><h2 className="text-sm font-semibold text-white">Sessões e dispositivos</h2></div><ShieldAlert size={18} className="text-red-300"/></div>
  {loading?<p className="mt-4 text-xs text-slate-500">Carregando evidência real…</p>:sessions.length===0?<p className="mt-4 text-xs text-slate-500">SEM EVIDÊNCIA: nenhuma sessão ativa retornada pela fonte de autenticação.</p>:<div className="mt-4 space-y-2">{sessions.map(s=><div key={s.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3"><div className="flex items-center gap-3"><MonitorSmartphone size={16} className="text-red-300"/><div><p className="text-xs text-slate-200">{s.user_agent||"Dispositivo sem identificação"}</p><p className="text-[10px] text-slate-500">{s.ip||"IP não disponível"} · atualizado {formatDateTimeLocalized(s.updated_at)}</p></div></div><button className="rounded border border-red-500/40 px-3 py-1 text-[10px] text-red-200" onClick={()=>void revoke(s.id)}>Encerrar</button></div>)}</div>}
  {message&&<p className="mt-3 text-[10px] text-red-200">{message}</p>}
 </section>;
}