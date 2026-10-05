export type NinjaAutomationTrigger =
  | { type: "lead_stage_changed"; from?: string; to?: string }
  | { type: "lead_score_reached"; minimumScore: number };

export type NinjaAutomationCondition =
  | { type: "score_at_least"; value: number }
  | { type: "source_is"; value: string }
  | { type: "stage_is"; value: string };

export type NinjaAutomationAction =
  | { type: "tag"; value: string }
  | { type: "notify"; value: string }
  | { type: "move_stage"; value: string }
  | { type: "send_message"; channel: "email" | "sms" | "whatsapp"; value: string; bulk?: boolean }
  | { type: "spend_money"; value: string };

export type NinjaAutomationWait = { minutes: number };

export type NinjaAutomationWorkflow = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: NinjaAutomationTrigger;
  conditions?: NinjaAutomationCondition[];
  wait?: NinjaAutomationWait;
  actions: NinjaAutomationAction[];
};

export type NinjaAutomationEvent = {
  type: "lead_stage_changed" | "lead_score_reached";
  from?: string;
  to?: string;
  score?: number;
  source?: string;
};

export type NinjaAutomationResult = {
  workflowId: string;
  matched: boolean;
  conditionsMatched: boolean;
  actions: NinjaAutomationAction[];
  waitMinutes: number;
};

function matchesTrigger(trigger: NinjaAutomationTrigger, event: NinjaAutomationEvent): boolean {
  if (trigger.type !== event.type) return false;
  if (trigger.type === "lead_stage_changed") {
    return (!trigger.from || trigger.from === event.from) && (!trigger.to || trigger.to === event.to);
  }
  return typeof event.score === "number" && event.score >= trigger.minimumScore;
}

function matchesCondition(condition: NinjaAutomationCondition, event: NinjaAutomationEvent): boolean {
  if (condition.type === "score_at_least") return typeof event.score === "number" && event.score >= condition.value;
  if (condition.type === "source_is") return event.source === condition.value;
  return event.to === condition.value;
}

function conditionsPass(workflow: NinjaAutomationWorkflow, event: NinjaAutomationEvent): boolean {
  return (workflow.conditions ?? []).every((condition) => matchesCondition(condition, event));
}

/** Evaluates intent only. It never claims an external action ran. */
export function evaluateNinjaAutomation(
  workflow: NinjaAutomationWorkflow,
  event: NinjaAutomationEvent,
): NinjaAutomationResult {
  const triggerMatched = workflow.enabled && matchesTrigger(workflow.trigger, event);
  const conditionsMatched = triggerMatched && conditionsPass(workflow, event);
  const matched = triggerMatched && conditionsMatched;
  const waitMinutes = workflow.wait?.minutes ?? 0;
  return { workflowId: workflow.id, matched, conditionsMatched, actions: matched ? workflow.actions : [], waitMinutes: matched ? waitMinutes : 0 };
}

export function validateNinjaWorkflow(workflow: NinjaAutomationWorkflow): boolean {
  return Boolean(
    workflow.id.trim() &&
    workflow.name.trim() &&
    workflow.actions.length > 0 &&
    workflow.trigger &&
    (!workflow.wait || (Number.isFinite(workflow.wait.minutes) && workflow.wait.minutes >= 0 && workflow.wait.minutes <= 525600)) &&
    (workflow.conditions ?? []).every((condition) =>
      condition.type === "score_at_least" ? Number.isFinite(condition.value) : condition.value.trim().length > 0,
    ),
  );
}

export type NinjaAutomationExecutionContext = { eventId: string; occurredAt: string };

export type NinjaAutomationExecution = NinjaAutomationResult & {
  eventId: string;
  occurredAt: string;
  status: "skipped" | "prepared";
  scheduledFor?: string;
};

export function executeNinjaAutomation(
  workflows: NinjaAutomationWorkflow[],
  event: NinjaAutomationEvent,
  context: NinjaAutomationExecutionContext,
): NinjaAutomationExecution[] {
  return workflows.filter(validateNinjaWorkflow).map((workflow) => {
    const result = evaluateNinjaAutomation(workflow, event);
    const occurredAt = Date.parse(context.occurredAt);
    const scheduledFor = result.matched && result.waitMinutes > 0 && Number.isFinite(occurredAt)
      ? new Date(occurredAt + result.waitMinutes * 60_000).toISOString()
      : undefined;
    return {
      ...result,
      eventId: context.eventId,
      occurredAt: context.occurredAt,
      status: result.matched ? "prepared" : "skipped",
      ...(scheduledFor ? { scheduledFor } : {}),
    };
  });
}

export type NinjaAutomationRuntimeStatus = "pending" | "running" | "success" | "failed" | "retrying";

export type NinjaAutomationSafetyContext = {
  mode?: "manual" | "autopilot";
  autopilotModuleKey?: string;
  autopilotModules?: Record<string, boolean>;
  humanConfirmed?: boolean;
  consent?: { emailOptInAt?: string | null; smsOptInAt?: string | null; whatsappOptInAt?: string | null };
  audit?: (record: NinjaAutopilotAuditRecord) => Promise<void>;
};

export type NinjaAutopilotAuditRecord = {
  workflowId: string;
  eventId: string;
  moduleKey: string;
  actionType: NinjaAutomationAction["type"];
  authorizedBy: string | null;
  authorizedAt: string | null;
  executedAt: string;
  success: boolean;
  changedSummary?: string;
  error?: string;
};

export type NinjaAutomationActionAdapter = {
  type: NinjaAutomationAction["type"];
  execute: (action: NinjaAutomationAction, context: { workflowId: string; eventId: string }) => Promise<void>;
};

export type NinjaAutomationRuntimeResult = {
  status: NinjaAutomationRuntimeStatus;
  executedActions: number;
  failedAction?: NinjaAutomationAction;
  error?: string;
};

function actionSafetyBlock(action: NinjaAutomationAction, safety: NinjaAutomationSafetyContext): string | null {
  if (safety.mode === "autopilot") {
    const moduleKey = safety.autopilotModuleKey?.trim();
    if (!moduleKey || safety.autopilotModules?.[moduleKey] !== true) return "autopilot_module_not_authorized";
    if (!safety.audit) return "autopilot_audit_required";
  }

  if (action.type === "send_message") {
    const consentAt = action.channel === "email"
      ? safety.consent?.emailOptInAt
      : action.channel === "sms"
        ? safety.consent?.smsOptInAt
        : safety.consent?.whatsappOptInAt;
    if (!consentAt) return "consent_required";
    if (action.bulk && !safety.humanConfirmed) return "human_confirmation_required";
  }

  if (action.type === "spend_money" && !safety.humanConfirmed) return "human_confirmation_required";
  return null;
}

/**
 * Executes only through explicitly supplied adapters.
 * Autopilot mode is fail-closed: the module must be explicitly enabled and an audit sink is mandatory.
 */
export async function runNinjaAutomationActions(
  execution: NinjaAutomationExecution,
  adapters: NinjaAutomationActionAdapter[],
  safety: NinjaAutomationSafetyContext = {},
): Promise<NinjaAutomationRuntimeResult> {
  if (execution.status !== "prepared" || !execution.matched) return { status: "success", executedActions: 0 };

  const adapterMap = new Map(adapters.map((adapter) => [adapter.type, adapter]));
  let executedActions = 0;

  for (const action of execution.actions) {
    const blocked = actionSafetyBlock(action, safety);
    if (blocked) return { status: "failed", executedActions, failedAction: action, error: blocked };

    const adapter = adapterMap.get(action.type);
    if (!adapter) {
      return { status: "failed", executedActions, failedAction: action, error: `No executor configured for action type: ${action.type}` };
    }

    const executedAt = new Date().toISOString();
    try {
      await adapter.execute(action, { workflowId: execution.workflowId, eventId: execution.eventId });
      executedActions += 1;
      if (safety.mode === "autopilot") {
        await safety.audit!({
          workflowId: execution.workflowId,
          eventId: execution.eventId,
          moduleKey: safety.autopilotModuleKey!,
          actionType: action.type,
          authorizedBy: null,
          authorizedAt: null,
          executedAt,
          success: true,
          changedSummary: `Autopilot executou ${action.type}`,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "automation_action_failed";
      if (safety.mode === "autopilot") {
        await safety.audit!({
          workflowId: execution.workflowId,
          eventId: execution.eventId,
          moduleKey: safety.autopilotModuleKey!,
          actionType: action.type,
          authorizedBy: null,
          authorizedAt: null,
          executedAt,
          success: false,
          error: message,
        });
      }
      return { status: "failed", executedActions, failedAction: action, error: message };
    }
  }

  return { status: "success", executedActions };
}
