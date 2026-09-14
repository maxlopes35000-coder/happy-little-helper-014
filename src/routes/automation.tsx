import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import {
  evaluateNinjaAutomation,
  type NinjaAutomationWorkflow,
} from "../services/ninja-automation-engine";

export const Route = createFileRoute("/automation")({ component: AutomationPage });

const workflow: NinjaAutomationWorkflow = {
  id: "high-score-alert",
  name: "Alerta de Lead Prioritário",
  enabled: true,
  trigger: { type: "lead_score_reached", minimumScore: 80 },
  actions: [
    { type: "tag", value: "PRIORIDADE" },
    { type: "notify", value: "Lead prioritário detectado" },
  ],
};

function AutomationPage() {
  const [score, setScore] = useState(85);
  const result = useMemo(
    () => evaluateNinjaAutomation(workflow, { type: "lead_score_reached", score }),
    [score],
  );

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-6 sm:p-8">
        <div className="mb-3"><span className="ninja-live"><span className="ninja-status-lamp" />AUTOMATION CORE</span></div>
        <PageHeader
          eyebrow="NINJA AUTOMATION"
          title="Workflow Command"
          description="WHEN → IF → THEN. O motor avalia regras; ações externas críticas continuam exigindo autorização e confirmação quando necessário."
        />

        <section className="mt-7 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
            <p className="ninja-section-label">ACTIVE WORKFLOW</p>
            <h2 className="mt-4 text-2xl font-semibold text-white">{workflow.name}</h2>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <div className="ninja-metric-panel rounded-xl p-4">
                <p className="text-xs tracking-[.14em] text-slate-500">WHEN</p>
                <p className="mt-3 text-sm text-white">Lead Score ≥ 80</p>
              </div>
              <div className="ninja-metric-panel rounded-xl p-4">
                <p className="text-xs tracking-[.14em] text-slate-500">THEN</p>
                <p className="mt-3 text-sm text-white">Tag prioridade</p>
              </div>
              <div className="ninja-metric-panel rounded-xl p-4">
                <p className="text-xs tracking-[.14em] text-slate-500">ACTION</p>
                <p className="mt-3 text-sm text-white">Notificar operação</p>
              </div>
            </div>
          </article>

          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">RULE SIMULATOR</p>
            <label className="mt-5 block text-sm text-slate-400">
              Score do lead: <span className="font-mono text-cyan-200">{score}</span>
              <input className="mt-4 w-full accent-cyan-400" type="range" min="0" max="100" value={score} onChange={(e) => setScore(Number(e.target.value))} />
            </label>
            <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4">
              <p className={result.matched ? "text-cyan-200" : "text-slate-400"}>
                {result.matched ? "● REGRA DISPARADA" : "○ AGUARDANDO CONDIÇÃO"}
              </p>
              <div className="mt-4 space-y-2 text-sm text-slate-400">
                {result.actions.length ? result.actions.map((action) => (
                  <p key={action.type + action.value}>→ {action.type}: {action.value}</p>
                )) : <p>Nenhuma ação será preparada enquanto a condição não for atingida.</p>}
              </div>
            </div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
