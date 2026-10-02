import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { DenseNinjaAiControlRoom } from "../components/modules/DenseNinjaAiControlRoom";
import { PageHeader } from "../components/ui/PageHeader";
import { useAutomationExecutions } from "../lib/ninja-crud";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";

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
  const m = metrics.data;

  const diagnosis = !m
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

      <DenseNinjaAiControlRoom metrics={m} executions={executions.data ?? []} />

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
