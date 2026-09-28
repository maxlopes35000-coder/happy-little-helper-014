import type { DataState } from "../../lib/ui-state";
import { ptBR } from "../../i18n/pt-BR";

export function ModuleState({state,title,onRetry}:{state:DataState;title:string;onRetry?:()=>void}){
  if(state==="success")return null;
  const message=state==="loading"?"Preparando este módulo…":state==="empty"?"Conecte uma fonte ou crie seu primeiro item para começar.":"Algo precisa de atenção antes que este módulo possa continuar.";
  return <div className="rounded-xl border border-white/10 bg-black/25 p-5 text-sm"><p className="font-medium text-white">{title}</p><p className="mt-1 text-slate-400">{message}</p>{state==="error"&&onRetry?<button onClick={onRetry} className="mt-3 rounded-lg border border-red-400/25 px-3 py-2 text-xs text-red-200">Tentar novamente</button>:null}</div>
}
