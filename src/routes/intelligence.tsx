import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { ModuleVisual } from "../components/modules/ModuleVisual";
import { PageHeader } from "../components/ui/PageHeader";
import aiCoreAsset from "@/assets/ninja-ai-core.jpg.asset.json";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

export const Route = createFileRoute("/intelligence")({
  head: () => ({
    meta: [
      { title: "NINJA Intelligence — NINJA PROMAX" },
      { name: "description", content: "Diagnósticos e recomendações baseados nos dados identificados da operação." },
      { property: "og:title", content: "NINJA Intelligence — NINJA PROMAX" },
      { property: "og:description", content: "Diagnósticos e recomendações baseados nos dados identificados da operação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntelligencePage,
});

function IntelligencePage() {
  const project = useCurrentProject();
  const metrics = useLiveMetrics(project.data?.projectId);
  const m = metrics.data;
  const diagnosis = !m ? "Aguardando dados reais do projeto." : m.spendCents <= 0 ? "Ainda não há investimento suficiente para uma análise estratégica." : m.conversions === 0 && m.trackedConversions === 0 ? "Há investimento registrado, mas nenhuma conversão: priorize a verificação do tracking, da oferta e da página." : m.roas < 1 ? "O retorno atribuído está abaixo do investimento: teste ajustes antes de aumentar orçamento." : "Os sinais atuais permitem testes controlados de melhoria e escala.";
  const recommendations = !m ? [] : [
    ...(m.spendCents > 0 && m.conversions + m.trackedConversions === 0 ? ["Audite primeiro o tracking e confirme se os eventos de conversão estão chegando corretamente.", "Depois revise a clareza da oferta e da página antes de aumentar o investimento."] : []),
    ...(m.roas < 1 && m.spendCents > 0 ? ["Não aumente orçamento agora; compare criativos, público e página para identificar o principal gargalo."] : []),
    ...(m.clicks > 0 && m.conversions + m.trackedConversions > 0 ? ["Crie um próximo teste controlado, alterando uma variável por vez para aprender o que melhora a conversão."] : []),
    ...(m.roas >= 1 && m.conversions + m.trackedConversions > 0 ? ["Se os resultados permanecerem consistentes, aumente a escala gradualmente e monitore ROAS e margem."] : []),
  ];
  const priority = !m ? "Aguardando contexto suficiente." : m.spendCents > 0 && m.conversions + m.trackedConversions === 0 ? "ALTA — validar tracking e conversão antes de otimizar orçamento." : m.roas < 1 && m.spendCents > 0 ? "ALTA — reduzir desperdício e encontrar o gargalo antes de escalar." : m.clicks > 0 && m.conversions + m.trackedConversions > 0 ? "MÉDIA — testar uma variável por vez para melhorar eficiência." : "BAIXA — continuar monitorando e preservar o aprendizado.";
  const strategy = !m ? [] : [
    { title: "Copy", action: "Use uma promessa específica que o produto realmente consiga cumprir e deixe o benefício principal claro." },
    { title: "Criativo", action: "Teste uma nova abordagem visual com uma única hipótese: atenção, demonstração ou benefício." },
    { title: "Oferta", action: "Revise clareza de preço, benefícios e objeções sem criar urgência ou escassez falsa." },
  ];
  const strategicScore = !m ? null : Math.max(0, Math.min(100, Math.round((m.roas >= 1 ? 35 : Math.max(0, m.roas * 35)) + ((m.conversions + m.trackedConversions) > 0 ? 30 : 0) + (m.clicks > 0 ? 20 : 0) + (m.spendCents > 0 ? 15 : 0))));
  const vision = !m ? "Conecte dados suficientes para a inteligência construir uma visão operacional." : strategicScore < 40 ? "Primeiro estabilize medição e conversão. Crescer sem saber onde está o gargalo aumenta o desperdício." : strategicScore < 70 ? "A operação já tem sinais para aprender. Priorize testes controlados e transforme cada resultado em decisão." : "A operação apresenta base para crescimento disciplinado. Preserve a eficiência enquanto escala gradualmente.";
  const testPlan = !m ? [] : [
    { step: "Hipótese", text: m.conversions + m.trackedConversions === 0 ? "A principal barreira pode estar entre o tracking e a conversão." : "Uma melhoria específica pode aumentar a eficiência atual." },
    { step: "Variável", text: "Altere apenas um elemento por teste: criativo, copy, público ou página." },
    { step: "Decisão", text: "Compare resultados suficientes e registre o aprendizado antes do próximo ajuste." },
  ];
  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-6 sm:p-8">
        <PageHeader eyebrow="NINJA INTELLIGENCE" title="Inteligência e IA" description="Diagnósticos, recomendações e propostas de ação precisam partir de dados identificados e sinais de confiança." />
        <ModuleVisual src={aiCoreAsset.url} alt="NINJA AI Core analisando métricas e apresentando diagnósticos e recomendações" eyebrow="NINJA AI STRATEGIST" title="Inteligência orientada ao resultado real" description="A visão do PDF une diagnóstico, previsão e recomendação. A IA não fabrica métricas, provas sociais ou promessas de resultado." loading="eager" />
        <section className="mb-6 rounded-2xl border border-white/10 bg-white/[.03] p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs tracking-[.2em] text-slate-400">VISÃO OPERACIONAL</p><p className="mt-2 text-sm leading-6 text-slate-300">{vision}</p></div>{strategicScore !== null ? <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-center"><p className="text-xs text-slate-400">SCORE</p><p className="text-2xl font-bold text-white">{strategicScore}/100</p></div> : null}</div><div className="mt-5 border-t border-white/10 pt-5"><p className="text-xs tracking-[.2em] text-slate-400">DIAGNÓSTICO ESTRATÉGICO</p><p className="mt-3 text-lg font-medium text-white">{diagnosis}</p><p className="mt-2 text-sm text-slate-400">Base: métricas disponíveis do projeto atual. A IA não inventa provas sociais, escassez ou resultados.</p><p className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-200"><span className="font-medium text-white">Prioridade atual:</span> {priority}</p>{recommendations.length > 0 ? <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs font-medium tracking-[.16em] text-slate-400">PRÓXIMAS RECOMENDAÇÕES</p><ul className="mt-3 space-y-2 text-sm leading-6 text-slate-200">{recommendations.map((item) => <li key={item}>• {item}</li>)}</ul></div> : null}</div></section><section className="mb-6 grid gap-4 md:grid-cols-3">{strategy.map((item) => <article key={item.title} className="rounded-2xl border border-white/10 bg-white/[.02] p-5"><h2 className="font-semibold text-white">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-400">{item.action}</p></article>)}</section><section className="mb-6 rounded-2xl border border-white/10 bg-white/[.02] p-6"><p className="text-xs tracking-[.2em] text-slate-400">PLANO DE PRÓXIMO TESTE</p><div className="mt-4 grid gap-4 md:grid-cols-3">{testPlan.map((item) => <article key={item.step} className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="font-medium text-white">{item.step}</p><p className="mt-2 text-sm leading-6 text-slate-400">{item.text}</p></article>)}</div></section><div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard actionLabel="Preparar motor" items={[{name:"Contratos de insight",detail:"Estrutura achados observados e suas evidências.",status:"ready"},{name:"Camada de recomendação",detail:"Prepara propostas de ação com limites de confirmação.",status:"ready"},{name:"Adapter de IA",detail:"Nenhum provedor está configurado.",status:"blocked"}]} />
          <RunPanel title="Prontidão da inteligência" description="Executa uma verificação local da arquitetura; não gera recomendações de negócio inventadas." />
        </div>
      </main>
    </AppShell>
  );
}