import { ListChecks } from "lucide-react";
import type { LiveMetrics } from "@/lib/ninja-data";
import { Link } from "@tanstack/react-router";
import { PainelComando, SeloDado } from "@/components/comando/PainelComando";
import { Led } from "@/components/ninja-ui/Led";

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
  return <PainelComando titulo="Hoje no comando" rotulo="Sugestões para revisar" acao={<ListChecks size={20} className="text-foreground" aria-hidden />}>
    <div className="mt-4 grid gap-2 md:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-2">{items.map((item,index)=><div key={item.label} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"><span className="font-mono text-sm text-muted-foreground">0{index+1}</span><span className="min-w-0 flex-1 text-sm text-foreground">{item.label}</span><Led id={`plano-${index}`} estado={item.state === "ALTA" ? "aviso" : "espera"} rotulo={item.state === "ALTA" ? "Prioridade alta" : item.state === "MÉDIA" ? "Prioridade média" : "Revisar"} /></div>)}</div>
      <div className="p-3"><p className="text-sm font-semibold text-foreground">Acessos rápidos</p><div className="mt-3 flex flex-wrap gap-2"><Link to="/campaigns" className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm text-foreground">Campanha</Link><Link to="/reports" className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm text-foreground">Nota</Link><Link to="/automation" className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm text-foreground">Automação</Link></div><div className="mt-4"><SeloDado selo="ESTIMADO" /><p className="mt-2 text-xs text-muted-foreground">Fonte: regras do plano diário sobre os dados disponíveis. Não são missões concluídas.</p></div></div>
    </div>
  </PainelComando>;
}
