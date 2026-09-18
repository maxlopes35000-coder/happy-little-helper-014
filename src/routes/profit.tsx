import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, Percent, Receipt, TrendingUp } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/profit")({ component: ProfitPage });

function ProfitPage() {
  const project = useCurrentProject();
  const live = useLiveMetrics(project.data?.projectId);
  const m = live.data;
  const cards = [
    [CircleDollarSign, "RECEITA LÍQUIDA", m ? formatMoney(m.netRevenueCents) : "—", "Pedidos e receita persistidos no projeto"],
    [TrendingUp, "LUCRO", m ? formatMoney(m.profitCents) : "—", "Receita menos mídia, taxas e custos disponíveis"],
    [Percent, "ROAS", m?.roas !== undefined ? m.roas.toFixed(2) : "—", "Calculado somente com evidência observada"],
    [Receipt, "REEMBOLSOS", m ? formatMoney(m.refundedCents) : "—", "Valores persistidos como reembolso"],
  ] as const;
  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA PROFIT" title="Profit Command" description="Visão financeira operacional com separação entre receita, custos, taxas, reembolsos e lucro."/><section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{cards.map(([Icon,label,value,detail])=><article key={label} className="ninja-metric-panel rounded-2xl p-6"><Icon className="text-[#39FF14]" size={20}/><p className="mt-4 text-[10px] tracking-[.18em] text-slate-500">{label}</p><p className="mt-3 text-2xl font-semibold text-white">{value}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></article>)}</section><section className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-6"><p className="font-mono text-[10px] tracking-[.2em] text-cyan-300">EVIDENCE CORE</p><h2 className="mt-3 text-xl font-semibold text-white">{m?.hasData ? "Dados observados carregados" : "Dados insuficientes"}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">{m?.hasData ? "Os números desta tela vêm do projeto autenticado e permanecem sujeitos à qualidade das integrações conectadas." : "Conecte Commerce, pedidos e fontes de mídia reais para preencher o relatório. Nenhuma receita ou lucro é inventado."}</p></section></main></AppShell>;
}