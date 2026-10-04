import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { DenseNinjaAiControlRoom } from "../components/modules/DenseNinjaAiControlRoom";
import { PageHeader } from "../components/ui/PageHeader";
import { useAutomationExecutions } from "../lib/ninja-crud";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";\nimport { useQuery } from "@tanstack/react-query";\nimport { supabase } from "../integrations/supabase/client";\nimport { buildNinjaScore, buildIntelligenceDiagnostic, aiCostStatus } from "../services/ninja-governance";\nimport { useState } from "react";

export const Route = createFileRoute("/intelligence")({
  head: () => ({
    meta: [
      { title: "NINJA AI — NINJA PROMAX" },
      { name: "description", content: "Sala operacional de inteligência do NINJA PROMAX, alimentada por dados observados e execuções persistidas." },
      { property: "og:title", content: "NINJA AI — NINJA PROMAX" },
      { property: "og:description", content: "Sala operacional de inteligência do NINJA PROMAX, alimentada por dados observados e execuções persistidas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntelligencePage,
});

function IntelligencePage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const metrics = useLiveMetrics(projectId);
  const executions = useAutomationExecutions(projectId);
  const m = metrics.data;\n  const [saved, setSaved] = useState(false);\n  const governance = useQuery({ enabled: Boolean(projectId), queryKey: ["c10-governance", projectId], queryFn: async () => { const { data, error } = await supabase.from("ninja_ai_governance" as never).select("id,autopilot_modules,demo_mode,provider,monthly_budget_cents,alert_threshold_percent" as never).eq("project_id", projectId!).maybeSingle(); if(error) throw error; return data as unknown as {id:string;autopilot_modules:Record<string,boolean>;demo_mode:boolean;provider:string|null;monthly_budget_cents:number;alert_threshold_percent:number}|null; }});\n  const aiAudit = useQuery({ enabled: Boolean(projectId), queryKey: ["c10-ai-audit", projectId], queryFn: async () => { const { data, error } = await supabase.from("ninja_ai_audit" as never).select("id,interaction_type,provider,tool_name,tool_allowed,applied,source_ids,cost_cents,created_at,response_summary" as never).eq("project_id", projectId!).order("created_at",{ascending:false}).limit(20); if(error) throw error; return data??[]; }});\n  const saveGovernance = async (modules:Record<string,boolean>) => { if(!projectId) return; const {error}=await supabase.from("ninja_ai_governance" as never).upsert({project_id:projectId,autopilot_modules:modules,demo_mode:governance.data?.demo_mode??false,provider:governance.data?.provider??null,monthly_budget_cents:governance.data?.monthly_budget_cents??0,alert_threshold_percent:governance.data?.alert_threshold_percent??80},{onConflict:"project_id"}); if(!error){setSaved(true);void governance.refetch();setTimeout(()=>setSaved(false),1800);} };

  const score = m ? buildNinjaScore({revenueCents:m.revenueCents,spendCents:m.spendCents,roas:m.roas,conversionRate:m.conversionRate,refundRate:m.refundRate,events:m.events,periodLabel:"período selecionado"}) : null;\n  const diagnostic = m ? buildIntelligenceDiagnostic({metric:"ROAS",value:m.roas,period:"período selecionado",source:"campaigns + orders",label:"OBSERVADO",updatedAt:null}) : null;\n  const costStatus = aiCostStatus(0, Number(governance.data?.monthly_budget_cents ?? 0), Number(governance.data?.alert_threshold_percent ?? 80));\n\n  const diagnosis = !m
    ? "Aguardando dados reais do projeto."
    : m.spendCents <= 0
      ? "Ainda não há investimento observado suficiente para uma leitura de mídia."
      : m.conversions === 0 && m.trackedConversions === 0
        ? "Há investimento registrado, mas nenhuma conversão observada; a primeira verificação deve ser tracking → oferta → página."
        : m.roas < 1
          ? "O retorno observado está abaixo do investimento; revise os gargalos antes de ampliar exposição."
          : "Existem sinais observados suficientes para testes controlados, preservando guardrails e confirmação humana.";

  const recommendations = !m ? [] : [
    ...(m.events === 0 ? ["Verifique o recebimento de eventos antes de interpretar qualquer queda de conversão."] : []),
    ...(m.spendCents > 0 && m.conversions + m.trackedConversions === 0 ? ["Audite a passagem entre clique, tracking e conversão antes de alterar orçamento."] : []),
    ...(m.roas < 1 && m.spendCents > 0 ? ["Compare criativo, público, oferta e página para localizar o gargalo observado."] : []),
    ...(m.clicks > 0 && m.conversions + m.trackedConversions > 0 ? ["Execute apenas um teste controlado por vez e registre o aprendizado antes do próximo ajuste."] : []),
  ];

  return <AppShell>
    <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="NINJA AI · SALA DE CONTROLE"
        title="Inteligência operacional"
        description="Estrutura completa de telemetria, saúde, fluxo, fila e diagnóstico. Nenhuma métrica de demonstração é apresentada como dado real."
      />

      <DenseNinjaAiControlRoom metrics={m} executions={executions.data ?? []} />\n\n      <section className="mt-3 grid gap-3 xl:grid-cols-[1fr_1fr]">\n        <article className="ninja-cyber-panel rounded-xl p-5">\n          <p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA SCORE · EXPLICÁVEL</p>\n          <div className="mt-2 flex items-end gap-3"><span className="text-5xl font-semibold text-white">{score?.score ?? "—"}</span><span className="text-[9px] text-slate-500">{score ? score.label : "SEM BASE"}</span></div>\n          <p className="mt-3 text-xs text-slate-400">{score?.formula ?? "Score indisponível sem métricas observadas."}</p>\n          {score&&<div className="mt-4 grid gap-2 sm:grid-cols-2">{score.factors.map(f=><div key={f.key} className="rounded-lg border border-white/8 p-3"><div className="flex justify-between text-[10px]"><span className="text-slate-300">{f.label}</span><span className="text-slate-500">{Math.round(f.value)} · {Math.round(f.weight*100)}%</span></div><p className="mt-1 text-[9px] text-slate-600">{f.source} · {f.period} · {f.labelKind}</p></div>)}</div>}\n        </article>\n        <article className="ninja-cyber-panel rounded-xl p-5">\n          <p className="font-mono text-[8px] tracking-[.2em] text-red-300">AUTOPILOT · GOVERNANÇA</p>\n          <p className="mt-2 text-xs text-slate-500">Desligado por padrão. Cada módulo precisa de autorização explícita.</p>\n          <div className="mt-4 grid gap-2">{["campaigns","media_amplifier","crm_automation","organic_publication"].map(key=>{const on=Boolean(governance.data?.autopilot_modules?.[key]);return <button key={key} onClick={()=>void saveGovernance({...governance.data?.autopilot_modules,[key]:!on})} className={"flex items-center justify-between rounded-lg border px-3 py-2 text-xs "+(on?"border-red-400/40 bg-red-500/10 text-red-100":"border-white/8 text-slate-500")}><span>{key}</span><span>{on?"ATIVO":"DESLIGADO"}</span></button>})}</div>\n          <p className="mt-3 text-[9px] text-amber-300">Ativar aqui autoriza a regra; não concede gasto acima dos tetos existentes nem substitui confirmação exigida.</p>{saved&&<p className="mt-2 text-[9px] text-emerald-300">Governança salva.</p>}\n        </article>\n      </section>\n      <section className="mt-3 grid gap-3 xl:grid-cols-[1fr_.8fr]">\n        <article className="ninja-cyber-panel rounded-xl p-5"><p className="font-mono text-[8px] tracking-[.2em] text-red-300">INTELLIGENCE SOURCES</p><p className="mt-2 text-xs text-slate-400">{diagnostic ? `Métrica: ${diagnostic.evidence.metric} · período: ${diagnostic.evidence.period} · fonte: ${diagnostic.evidence.source} · estado: ${diagnostic.evidence.label}` : "Sem evidência suficiente."}</p><p className="mt-3 text-xs text-slate-500">{diagnostic?.cause ?? "Sem causa inferível."}</p><p className="mt-2 text-xs text-slate-500">{diagnostic?.action ?? "Sem ação sugerida."}</p><p className="mt-2 text-[9px] text-slate-600">{diagnostic?.impact ?? "Impacto não estimado."}</p></article>\n        <article className="ninja-cyber-panel rounded-xl p-5"><p className="font-mono text-[8px] tracking-[.2em] text-red-300">AI COST CONTROL</p><p className="mt-2 text-xs text-slate-400">Orçamento mensal configurado: R$ {(Number(governance.data?.monthly_budget_cents??0)/100).toFixed(2)} · limiar: {governance.data?.alert_threshold_percent??80}%</p><p className="mt-2 text-[9px] text-slate-500">Estado observado: {costStatus.status}. Sem orçamento configurado, nenhuma cobrança é inferida.</p></article>\n      </section>\n      <section className="mt-3 ninja-cyber-panel rounded-xl p-5"><p className="font-mono text-[8px] tracking-[.2em] text-red-300">AUDIT AI · ÚLTIMAS INTERAÇÕES</p>{aiAudit.data?.length?<div className="mt-3 space-y-2">{aiAudit.data.map((a)=><div key={String(a.id)} className="rounded-lg border border-white/8 p-3 text-[9px] text-slate-500"><span className="text-slate-300">{String(a.interaction_type)}</span> · tool {String(a.tool_name??"—")} · permitido {a.tool_allowed?"SIM":"NÃO"} · aplicada {a.applied?"SIM":"NÃO"} · {new Date(String(a.created_at)).toLocaleString("pt-BR")}</div>)}</div>:<p className="mt-3 text-xs text-slate-600">Nenhuma interação de IA persistida. Nenhum evento de demonstração é criado.</p>}</section>

      <section className="mt-3 grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
        <article className="ninja-cyber-panel rounded-xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[8px] tracking-[.2em] text-red-300">DIAGNÓSTICO OBSERVADO</p>
              <h2 className="mt-1 text-lg font-semibold text-white">Leitura atual da operação</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">{diagnosis}</p>
            </div>
            <span className="rounded-full border border-white/8 px-2 py-1 font-mono text-[7px] text-slate-600">{m ? "OBSERVADO" : "SEM FONTE"}</span>
          </div>
          {recommendations.length ? <div className="mt-5 border-t border-white/6 pt-4"><p className="font-mono text-[8px] tracking-[.16em] text-red-300">PRÓXIMOS PONTOS DE INVESTIGAÇÃO</p><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">{recommendations.map((item) => <li key={item}>• {item}</li>)}</ul></div> : <p className="mt-5 rounded-lg border border-dashed border-white/8 p-3 text-[9px] text-slate-600">Nenhuma recomendação adicional pode ser inferida sem evidência suficiente.</p>}
        </article>

        <article className="ninja-cyber-panel rounded-xl p-5">
          <p className="font-mono text-[8px] tracking-[.2em] text-red-300">LIMITES DA IA</p>
          <h2 className="mt-1 text-sm font-semibold text-white">Controle humano preservado</h2>
          <div className="mt-4 space-y-2 text-[9px] leading-5 text-slate-500">
            <p>• Nenhum provedor LLM é tratado como conectado sem credencial e prova externa.</p>
            <p>• Ações de mídia continuam separadas do diagnóstico.</p>
            <p>• Gastos e mutações externas exigem confirmação e guardrails.</p>
            <p>• Dados ausentes aparecem como espera, não como estimativa silenciosa.</p>
          </div>
        </article>
      </section>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.2fr_.8fr]">
        <ModuleBoard actionLabel="Preparar motor" items={[
          { name: "Contratos de insight", detail: "Estrutura achados observados e suas evidências.", status: "ready" },
          { name: "Camada de recomendação", detail: "Prepara propostas de ação com limites de confirmação.", status: "ready" },
          { name: "Provedor de IA", detail: "Nenhum provedor externo está confirmado neste projeto.", status: "blocked" },
        ]} />
        <RunPanel title="Prontidão da inteligência" description="Executa verificações locais da arquitetura; não inventa recomendações de negócio." />
      </div>
    </main>
  </AppShell>;
}
