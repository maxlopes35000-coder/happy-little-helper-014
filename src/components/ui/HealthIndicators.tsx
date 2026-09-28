import { Activity,Database,Link2,Radio,Webhook } from "lucide-react";
import { ptBR } from "../../i18n/pt-BR";

const items=[[ptBR.health.tracking,Radio],[ptBR.health.integrations,Link2],[ptBR.health.quality,Database],[ptBR.health.attribution,Activity],[ptBR.health.webhooks,Webhook],[ptBR.health.api,Activity]] as const;

export function HealthIndicators(){
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {items.map(([label,Icon])=><div key={label} className="rounded-xl border border-white/10 bg-black/25 p-4">
      <div className="flex items-center justify-between"><Icon size={17} className="text-red-300"/><span className="text-[10px] uppercase tracking-wider text-amber-300">{ptBR.health.disconnected}</span></div>
      <p className="mt-4 text-sm font-medium">{label}</p>
      <p className="mt-1 text-xs text-slate-500">{ptBR.health.connectSource}</p>
    </div>)}
  </div>
}
