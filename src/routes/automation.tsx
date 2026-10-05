import { createFileRoute } from "@tanstack/react-router";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { AutomationHubPanel } from "../components/modules/DenseStructureDepth";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import {
  useAutomationExecutions,
  useAutomationWorkflows,
  useCreateAutomationExecution,
  useCreateAutomationWorkflow,
  useDeleteAutomationWorkflow,
} from "../lib/ninja-crud";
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
  name: "Lead prioritário",
  enabled: true,
  trigger: { type: "lead_score_reached", minimumScore: 80 },
  conditions: [],
  wait: { minutes: 0 },
  actions: [{ type: "tag", value: "PRIORIDADE" }],
};

function AutomationPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const workflows = useAutomationWorkflows(projectId);
  const executions = useAutomationExecutions(projectId);
  const createWorkflow = useCreateAutomationWorkflow(projectId);
  const createExecution = useCreateAutomationExecution(projectId);
  const deleteWorkflow = useDeleteAutomationWorkflow(projectId);
  const [workflow, setWorkflow] = useState<NinjaAutomationWorkflow>(initialWorkflow);
  const [eventScore, setEventScore] = useState(85);
  const [eventSource, setEventSource] = useState("meta");
  const [message, setMessage] = useState("");

  const event: NinjaAutomationEvent = {
    type: workflow.trigger.type,
    score: eventScore,
    source: eventSource,
    ...(workflow.trigger.type === "lead_stage_changed" ? { to: workflow.trigger.to ?? "qualified" } : {}),
  };
  const persistedWorkflow = workflows.data?.find((item) => item.name === workflow.name);
  const execution = useMemo(
    () => executeNinjaAutomation(
      [{ ...workflow, id: persistedWorkflow?.id ?? workflow.id }],
      event,
      { eventId: crypto.randomUUID(), occurredAt: new Date().toISOString() },
    )[0],
    [workflow, persistedWorkflow?.id, eventScore, eventSource],
  );
  const valid = validateNinjaWorkflow(workflow);

  const addCondition = (condition: NinjaAutomationCondition) =>
    setWorkflow((current) => ({ ...current, conditions: [...(current.conditions ?? []), condition] }));
  const addAction = (action: NinjaAutomationAction) =>
    setWorkflow((current) => ({ ...current, actions: [...current.actions, action] }));

  const persist = async () => {
    if (!projectId || !valid) return;
    try {
      await createWorkflow.mutateAsync({
        name: workflow.name,
        enabled: workflow.enabled,
        trigger: workflow.trigger,
        conditions: workflow.conditions ?? [],
        wait_minutes: workflow.wait?.minutes ?? 0,
        actions: workflow.actions,
      });
      setMessage("Automação persistida no projeto.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao persistir workflow.");
    }
  };

  const recordSimulation = async () => {
    if (!projectId || !execution) return;
    try {
      const stored = await createExecution.mutateAsync({
        workflow_id: execution.workflowId,
        event_id: execution.eventId,
        status: execution.status === "prepared" ? "pending" : "skipped",
        matched: execution.matched,
        actions: execution.actions,
        scheduled_for: execution.scheduledFor ?? null,
      });
      setMessage(`Execução registrada: ${stored.id.slice(0, 8)}…`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao registrar execução.");
    }
  };

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3"><span className="ninja-live"><span className="ninja-status-lamp" />NÚCLEO DE AUTOMAÇÃO</span></div>
        <PageHeader eyebrow="NINJA AUTOMAÇÃO" title="Central de Automação" description="QUANDO → SE → ENTÃO → ESPERA → AÇÃO, com persistência por projeto e execução explicitamente auditável." />

        <AutomationHubPanel workflows={workflows.data ?? []} executions={executions.data ?? []} />

        <section className="mt-7 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
          <article className="ninja-data-stream rounded-2xl border border-red-300/15 bg-black/25 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="ninja-section-label">CONSTRUTOR DE AUTOMAÇÃO</p><h2 className="mt-2 text-2xl font-semibold text-white">{workflow.name}</h2></div>
              <span className={`rounded-full border px-3 py-1 text-xs ${valid ? "border-emerald-400/30 text-emerald-200" : "border-red-400/30 text-red-200"}`}>{valid ? "WORKFLOW VÁLIDO" : "WORKFLOW INVÁLIDO"}</span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-xs uppercase tracking-[.14em] text-slate-500">Nome<input value={workflow.name} onChange={(e) => setWorkflow({ ...workflow, name: e.target.value })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
              <label className="text-xs uppercase tracking-[.14em] text-slate-500">Gatilho<select value={workflow.trigger.type} onChange={(e) => setWorkflow({ ...workflow, trigger: e.target.value === "lead_stage_changed" ? { type: "lead_stage_changed", to: "qualified" } : { type: "lead_score_reached", minimumScore: 80 } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white"><option value="lead_score_reached">Pontuação de lead atingida</option><option value="lead_stage_changed">Etapa do lead alterada</option></select></label>
            </div>

            {workflow.trigger.type === "lead_score_reached" && <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">QUANDO · pontuação mínima<input type="number" min="0" max="100" value={workflow.trigger.minimumScore} onChange={(e) => setWorkflow({ ...workflow, trigger: { type: "lead_score_reached", minimumScore: Number(e.target.value) } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>}

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-black/25 p-4"><p className="ninja-section-label">SE · CONDIÇÕES</p><div className="mt-3 space-y-2">{(workflow.conditions ?? []).map((condition, index) => <div key={`${condition.type}-${index}`} className="flex justify-between rounded-lg bg-white/[.03] p-3 text-sm text-slate-300"><span>{condition.type.replaceAll("_", " ")}: {String(condition.value)}</span><button onClick={() => setWorkflow((current) => ({ ...current, conditions: (current.conditions ?? []).filter((_, i) => i !== index) }))} className="text-red-300">remover</button></div>)}</div><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => addCondition({ type: "source_is", value: "meta" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Fonte = meta</button><button onClick={() => addCondition({ type: "score_at_least", value: 90 })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Pontuação ≥ 90</button></div></div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-4"><p className="ninja-section-label">ENTÃO · AÇÕES</p><div className="mt-3 space-y-2">{workflow.actions.map((action, index) => <div key={`${action.type}-${index}`} className="flex justify-between rounded-lg bg-white/[.03] p-3 text-sm text-slate-300"><span>{action.type.replaceAll("_", " ")}: {action.value}</span><button onClick={() => setWorkflow((current) => ({ ...current, actions: current.actions.filter((_, i) => i !== index) }))} className="text-red-300">remover</button></div>)}</div><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => addAction({ type: "tag", value: "PRIORIDADE" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Etiqueta</button><button onClick={() => addAction({ type: "notify", value: "Lead prioritário" })} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">+ Notificar</button><button onClick={() => addAction({ type: "send_message", channel: "whatsapp", value: "Mensagem preparada" })} className="rounded-lg border border-amber-400/20 px-3 py-2 text-xs text-amber-200">+ Mensagem (opt-in)</button><button onClick={() => addAction({ type: "spend_money", value: "Ação com gasto externo" })} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-200">+ Ação com gasto</button></div></div>
            </div>

            <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">ESPERA · minutos<input type="number" min="0" max="525600" value={workflow.wait?.minutes ?? 0} onChange={(e) => setWorkflow({ ...workflow, wait: { minutes: Number(e.target.value) } })} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <div className="mt-5 rounded-xl border border-amber-400/20 bg-amber-500/[.04] p-4 text-xs text-amber-100">Mensagens por e-mail, SMS ou WhatsApp só podem executar quando o contato tiver opt-in registrado. A primeira execução que envolva gasto ou mensagem em massa exige confirmação humana. Sem essa evidência, a execução fica bloqueada.</div>\n            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={persist} disabled={!valid || createWorkflow.isPending} className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm text-red-100 disabled:opacity-40">{createWorkflow.isPending ? "SALVANDO…" : "SALVAR AUTOMAÇÃO"}</button>
              <button onClick={recordSimulation} disabled={!projectId || !execution || execution.workflowId === workflow.id || createExecution.isPending} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 disabled:opacity-40">REGISTRAR EXECUÇÃO</button>
            </div>
            <p className="mt-3 text-xs text-slate-500">{persistedWorkflow ? "Automação persistida selecionada para execução." : "Salve esta automação antes de registrar uma execução."} Ações externas continuam protegidas: preparar/registrar não significa que uma API externa foi executada.</p>
            {message && <p className="mt-3 text-xs text-red-200">{message}</p>}
          </article>

          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">EXECUÇÃO + HISTÓRICO</p>
            <label className="mt-5 block text-xs uppercase tracking-[.14em] text-slate-500">Pontuação do evento<input type="number" min="0" max="100" value={eventScore} onChange={(e) => setEventScore(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <label className="mt-4 block text-xs uppercase tracking-[.14em] text-slate-500">Fonte do evento<input value={eventSource} onChange={(e) => setEventSource(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-white" /></label>
            <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-5"><p className={execution?.matched ? "text-emerald-200" : "text-slate-400"}>{execution?.matched ? "● AUTOMAÇÃO CORRESPONDENTE" : "○ CONDIÇÃO NÃO ATENDIDA"}</p><div className="mt-4 space-y-2 text-sm text-slate-400"><p>Condições: {execution?.conditionsMatched ? "atendidas" : "não atendidas"}</p><p>Espera: {execution?.waitMinutes ?? 0} min</p><p>Ações preparadas: {execution?.actions.length ?? 0}</p>{execution?.scheduledFor && <p>Agendamento previsto: {execution.scheduledFor}</p>}</div></div>
            <div className="mt-6"><p className="ninja-section-label">AUTOMAÇÕES SALVAS</p><div className="mt-3 space-y-2">{workflows.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : (workflows.data ?? []).length === 0 ? <p className="text-sm text-slate-500">Nenhum workflow persistido.</p> : workflows.data?.map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg border border-white/10 p-3"><div><p className="text-sm text-white">{item.name}</p><p className="text-xs text-slate-500">{item.enabled ? "ATIVADA" : "DESATIVADA"} · espera {item.wait_minutes}m</p></div><button onClick={() => deleteWorkflow.mutate(item.id)} className="text-xs text-red-300">Excluir</button></div>)}</div></div>
            <div className="mt-6"><p className="ninja-section-label">REGISTRO DE EXECUÇÕES</p><div className="mt-3 space-y-2">{executions.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : (executions.data ?? []).slice(0, 8).map((item) => <div key={item.id} className="rounded-lg border border-white/10 p-3"><div className="flex justify-between"><span className="text-xs text-slate-300">{item.status.toUpperCase()}</span><span className="text-xs text-slate-600">{formatDateTimeLocalized(item.created_at)}</span></div><p className="mt-1 text-xs text-slate-500">evento {item.event_id} · condição {item.matched ? "atendida" : "não atendida"}</p></div>)}</div></div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
