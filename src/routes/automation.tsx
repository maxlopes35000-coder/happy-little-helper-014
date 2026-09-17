import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/automation")({ component: AutomationPage });

function AutomationPage() {
  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-6 sm:p-8">
        <div className="mb-3">
          <span className="ninja-live">
            <span className="ninja-status-lamp" />AUTOMATION CORE
          </span>
        </div>
        <PageHeader
          eyebrow="NINJA AUTOMATION"
          title="Workflow Command"
          description="WHEN → IF → THEN → WAIT → ACTION. Os workflows operacionais são carregados do projeto autenticado; nenhuma regra fictícia é exibida como ativa."
        />

        <section className="mt-7 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
            <p className="ninja-section-label">WORKFLOW RUNTIME</p>
            <h2 className="mt-4 text-2xl font-semibold text-white">Nenhum workflow operacional carregado</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              O núcleo de automação está preparado para workflows persistidos. Enquanto não houver
              um workflow real disponível para este projeto, a plataforma não inventa condições,
              leads, ações ou execuções.
            </p>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {[
                ["WHEN", "Gatilho persistido"],
                ["IF", "Condições persistidas"],
                ["ACTION", "Execução autorizada"],
              ].map(([label, value]) => (
                <div key={label} className="ninja-metric-panel rounded-xl p-4">
                  <p className="text-xs tracking-[.14em] text-slate-500">{label}</p>
                  <p className="mt-3 text-sm text-slate-300">{value}</p>
                  <p className="mt-2 text-xs text-slate-500">Dados insuficientes</p>
                </div>
              ))}
            </div>
          </article>

          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">RUNTIME STATUS</p>
            <div className="mt-5 rounded-xl border border-white/10 bg-black/30 p-5">
              <p className="text-slate-300">○ AGUARDANDO WORKFLOW REAL</p>
              <div className="mt-4 space-y-2 text-sm text-slate-500">
                <p>• Nenhuma execução preparada.</p>
                <p>• Nenhuma ação externa declarada como concluída.</p>
                <p>• Nenhum dado de demonstração exposto no fluxo operacional.</p>
              </div>
            </div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
