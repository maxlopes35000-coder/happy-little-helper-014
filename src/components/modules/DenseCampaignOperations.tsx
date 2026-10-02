import { Activity, Gauge, Map, ShieldCheck, Target } from "lucide-react";
import type { LiveMetrics } from "@/lib/ninja-data";
import type { CampaignRow } from "@/lib/ninja-crud";

export function DenseCampaignOperations({ metrics, campaigns }: { metrics: LiveMetrics | undefined; campaigns: CampaignRow[] }) {
  const observed = Boolean(metrics?.hasData);
  const liveCampaigns = campaigns.filter((c) => c.status !== "archived");
  const money = metrics ? "R$ " + (metrics.spendCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "—";
  const revenue = metrics ? "R$ " + (metrics.netRevenueCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "—";
  const roas = metrics && metrics.spendCents > 0 ? (metrics.netRevenueCents / metrics.spendCents).toFixed(2) + "x" : "—";
  return <section className="mt-6 space-y-3">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {[["INVESTIMENTO", money], ["RECEITA", revenue], ["ROAS", roas], ["CLIQUES", metrics ? String(metrics.clicks) : "—"], ["CAMPANHAS", observed ? String(liveCampaigns.length) : "—"]].map(([label,value])=><article key={label} className="ninja-cyber-panel rounded-xl p-4"><p className="font-mono text-[8px] tracking-[.18em] text-slate-600">{label}</p><p className="mt-3 text-xl font-semibold text-white">{value}</p><p className="mt-1 font-mono text-[7px] text-slate-700">{observed ? "OBSERVADO" : "AGUARDANDO FONTE"}</p></article>)}
    </div>
    <div className="grid gap-3 xl:grid-cols-[1.45fr_.75fr]">
      <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">MAPA OPERACIONAL</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxo da campanha</h2></div><Map size={17} className="text-red-300"/></div>
        <div className="mt-5 grid gap-2 md:grid-cols-4">{["Fonte","Campanha","Conversão","Receita"].map((stage,i)=><div key={stage} className="relative rounded-lg border border-white/7 bg-black/20 p-4"><span className="font-mono text-[7px] text-slate-700">0{i+1}</span><p className="mt-3 text-[10px] text-slate-200">{stage}</p><p className="mt-1 text-[8px] leading-4 text-slate-700">{observed ? "Sinal observado no projeto" : "Aguardando sinal"}</p>{i<3&&<span className="absolute -right-2 top-1/2 hidden h-px w-2 bg-red-400/20 md:block"/>}</div>)}</div>
      </article>
      <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2"><ShieldCheck size={16} className="text-red-300"/><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">GUARDRAILS</p><h2 className="mt-1 text-sm font-semibold text-white">Controle de exposição</h2></div></div><div className="mt-4 space-y-2">
        <GuardrailState label="Teto diário" status="ATIVO" detail="Regra de teto diário disponível no motor de controle." />
        <GuardrailState label="Teto total" status="ATIVO" detail="Teto total é avaliado quando existe regra configurada e gasto observado." />
        <GuardrailState label="Pausa automática" status="ATIVO" detail="A pausa só ocorre quando a regra de pausa por teto decide pausar." />
        <GuardrailState label="CPA / ROAS / CPC" status="ATIVO" detail="Limiares são avaliados somente com métricas observadas válidas." />
        <GuardrailState label="Escala automática" status="PARCIAL" detail="O fluxo de configuração existe; execução de escala permanece condicionada ao comando operacional." />
        <GuardrailState label="Confirmação e auditoria" status="ATIVO" detail="Mutações críticas exigem confirmação e deixam trilha segura." />
      </div></article>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      <article className="ninja-cyber-panel rounded-xl p-4"><Gauge size={16} className="text-red-300"/><p className="mt-3 text-[9px] text-slate-600">ROAS</p><p className="mt-1 text-lg text-white">{roas}</p></article>
      <article className="ninja-cyber-panel rounded-xl p-4"><Target size={16} className="text-red-300"/><p className="mt-3 text-[9px] text-slate-600">CONVERSÕES</p><p className="mt-1 text-lg text-white">{metrics ? metrics.conversions : "—"}</p></article>
      <article className="ninja-cyber-panel rounded-xl p-4"><Activity size={16} className="text-red-300"/><p className="mt-3 text-[9px] text-slate-600">CAMPANHAS ATIVAS</p><p className="mt-1 text-lg text-white">{observed ? liveCampaigns.length : "—"}</p></article>
    </div>
  </section>;
}
\n\nfunction GuardrailState({ label, status, detail }: { label: string; status: "ATIVO" | "PARCIAL"; detail: string }) {\n  return <div className="rounded-lg border border-white/7 bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><span className="text-[9px] text-slate-300">{label}</span><span className={`font-mono text-[7px] ${status === "ATIVO" ? "text-red-300" : "text-amber-300"}`}>{status}</span></div><p className="mt-1 text-[7px] leading-4 text-slate-600">{detail}</p></div>;\n}