import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import {
  executeNinjaAutomation,
  validateNinjaWorkflow,
  type NinjaAutomationAction,
  type NinjaAutomationCondition,
  type NinjaAutomationEvent,
  type NinjaAutomationWorkflow,
} from "../services/ninja-automation-engine";

export const Route = createFileRoute("/automation")({ component: AutomationPage });

const initialWorkflow: NinjaAutomationWorkflow = {
  id: "workflow-local-draft",
  name: "Novo workflow",
  enabled: true,
  trigger: { type: "lead_score_reached", minimumScore: 80 },
  conditions: [],
  wait: { minutes: 0 },
  actions: [{ type: "tag", value: "PRIORIDADE" }],
};

function AutomationPage() {
  const [workflow, setWorkflow] = useState<NinjaAutomationWorkflow>(initialWorkflow);
  const [eventScore, setEventScore] = useState(85);
  const [eventSource, setEventSource] = useState("meta");
  const [saved, setSaved] = useState(false);

  const event: NinjaAutomationEvent = {
    type: workflow.trigger.type,
    score: eventScore,
    source: eventSource,
    ...(workflow.trigger.type === "lead_stage_changed" ? { to: "qualified" } : {}),
  };
  const execution = useMemo(
    () => executeNinjaAutomation([workflow], event, { eventId: "local-simulation", occurredAt: new Date().toISOString() })[0],
    [workflow, eventScore, eventSource],
  );
  const valid = validateNinjaWorkflow(workflow);

  const addCondition = (condition: NinjaAutomationCondition) =>
    setWorkflow((current) => ({ ...current, conditions: [...(current.conditions ?? []), condition] }));
  const removeCondition = (index: number) =>
    setWorkflow((current) => ({ ...current, conditions: (current.conditions ?? []).filter((_, i) => i !== index) }));
  const addAction = (action: NinjaAutomationAction) =>
    setWorkflow((current) => ({ ...current, actions: [...current.actions, action] }));

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3"><span className="ninja-live"><span className="ninja-status-lamp" />AUTOMATION CORE</span></div>
        <PageHeader eyebrow="NINJA AUTOMATION" title="Workflow Command" description="WHEN → IF → THEN → WAIT → ACTION. Configure, validate and simulate workflows without claiming external execution." />

        <section className="mt-7 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
          <article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="ninja-section-label">WORKFLOW BUILDER</p><h2 className="mt-2 text-2xl font-semibold text-white">{workflow.name}</h2></div>
              <span className={`rounded-full border px-3 py-1 text-xs ${valid ? "border-emerald-400/30 text-emerald-200" : "border-red-400/30 text-red-200"}`}>{valid ? "VALID WORKFLOW" : "INVALID WORKFLOW"}</span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-xs uppercase tracking-[.14em] text-slate-500">Name<input value={workflow.name} onChange={(e) => setWorkflow({ ...workflow, name: e.target.value })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
              <label className="text-xs uppercase tracking-[.14em] text-slate-500">Trigger<select value={workflow.trigger.type} onChange={(e) => setWorkflow({ ...workflow, trigger: e.target.value === "lead_stage_changed" ? { type: "lead_stage_changed", to: "qualified" } : { type: "lead_score_reached", minimumScore: 80 } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white"><option value="lead_score_reached">Lead score reached</option><option value="lead_stage_changed">Lead stage changed</option></select></label>
            </div>

            {workflow.trigger.type === "lead_score_reached" && <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">WHEN · minimum score<input type="number" min="0" max="100" value={workflow.trigger.minimumScore} onChange={(e) => setWorkflow({ ...workflow, trigger: { type: "lead_score_reached", minimumScore: Number(e.target.value) } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>}

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-black/25 p-4"><p className="ninja-section-label">IF · CONDITIONS</p><div className="mt-3 space-y-2">{(workflow.conditions ?? []).map((condition, index) => <div key={`${condition.type}-${index}`} className="flex justify-between rounded-lg bg-white/[.03] p-3 text-sm text-slate-300"><span>{condition.type.replaceAll("_", " ")}: {condition.value}</span><button onClick={() => removeCondition(index)} className="text-red-300">remove</button></div>)}</div><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => addCondition({ type: "source_is", value: "meta" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Source = meta</button><button onClick={() => addCondition({ type: "score_at_least", value: 90 })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Score ≥ 90</button></div></div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-4"><p className="ninja-section-label">THEN · ACTIONS</p><div className="mt-3 space-y-2">{workflow.actions.map((action, index) => <div key={`${action.type}-${index}`} className="flex justify-between rounded-lg bg-white/[.03] p-3 text-sm text-slate-300"><span>{action.type.replaceAll("_", " ")}: {action.value}</span><button onClick={() => setWorkflow({ ...workflow, actions: workflow.actions.filter((_, i) => i !== index) })} className="text-red-300">remove</button></div>)}</div><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => addAction({ type: "tag", value: "PRIORIDADE" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Tag</button><button onClick={() => addAction({ type: "notify", value: "Lead prioritário" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Notify</button></div></div>
            </div>

            <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">WAIT · minutes<input type="number" min="0" max="525600" value={workflow.wait?.minutes ?? 0} onChange={(e) => setWorkflow({ ...workflow, wait: { minutes: Number(e.target.value) } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 1800); }} disabled={!valid} className="mt-5 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm text-red-100 disabled:opacity-40">{saved ? "RASCUNHO VALIDADO" : "VALIDAR WORKFLOW"}</button>
            <p className="mt-3 text-xs text-slate-500">Este builder prepara configuração local. Nenhuma ação externa é declarada como executada.</p>
          </article>

          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">RUNTIME SIMULATOR</p>
            <p className="mt-3 text-sm text-slate-400">Simule um evento para conferir o motor antes de conectar uma fonte real.</p>
            <label className="mt-5 block text-xs uppercase tracking-[.14em] text-slate-500">Event score<input type="number" min="0" max="100" value={eventScore} onChange={(e) => setEventScore(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">Event source<input value={eventSource} onChange={(e) => setEventSource(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-5"><p className={execution?.matched ? "text-emerald-200" : "text-slate-400"}>{execution?.matched ? "● WORKFLOW MATCHED" : "○ CONDITION NOT MET"}</p><div className="mt-4 space-y-2 text-sm text-slate-400"><p>Conditions: {execution?.conditionsMatched ? "matched" : "not matched"}</p><p>Wait: {execution?.waitMinutes ?? 0} min</p><p>Prepared actions: {execution?.actions.length ?? 0}</p>{execution?.scheduledFor && <p>Scheduled intent: {execution.scheduledFor}</p>}</div></div>
            <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 text-xs leading-6 text-slate-500">STATUS: {workflow.enabled ? "ENABLED" : "DISABLED"} · SOURCE: local simulation · CONFIDENCE: deterministic engine test</div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
