export type NinjaAutomationTrigger =
  | { type: "lead_stage_changed"; from?: string; to?: string }
  | { type: "lead_score_reached"; minimumScore: number };

export type NinjaAutomationAction =
  | { type: "tag"; value: string }
  | { type: "notify"; value: string }
  | { type: "move_stage"; value: string };

export type NinjaAutomationWorkflow = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: NinjaAutomationTrigger;
  actions: NinjaAutomationAction[];
};

export type NinjaAutomationEvent = {
  type: "lead_stage_changed" | "lead_score_reached";
  from?: string;
  to?: string;
  score?: number;
};

export type NinjaAutomationResult = {
  workflowId: string;
  matched: boolean;
  actions: NinjaAutomationAction[];
};

function matches(trigger: NinjaAutomationTrigger, event: NinjaAutomationEvent): boolean {
  if (trigger.type !== event.type) return false;
  if (trigger.type === "lead_stage_changed") {
    return (!trigger.from || trigger.from === event.from) &&
      (!trigger.to || trigger.to === event.to);
  }
  return typeof event.score === "number" && event.score >= trigger.minimumScore;
}

/**
 * Evaluates workflow rules only. External execution remains separate so critical
 * integrations can enforce authorization and human confirmation.
 */
export function evaluateNinjaAutomation(
  workflow: NinjaAutomationWorkflow,
  event: NinjaAutomationEvent,
): NinjaAutomationResult {
  const matched = workflow.enabled && matches(workflow.trigger, event);
  return {
    workflowId: workflow.id,
    matched,
    actions: matched ? workflow.actions : [],
  };
}

export function validateNinjaWorkflow(workflow: NinjaAutomationWorkflow): boolean {
  return Boolean(
    workflow.id &&
    workflow.name.trim() &&
    workflow.actions.length > 0 &&
    workflow.trigger,
  );
}


export type NinjaAutomationExecutionContext = {
  eventId: string;
  occurredAt: string;
};

export type NinjaAutomationExecution = NinjaAutomationResult & {
  eventId: string;
  occurredAt: string;
  status: "skipped" | "prepared";
};

export function executeNinjaAutomation(
  workflows: NinjaAutomationWorkflow[],
  event: NinjaAutomationEvent,
  context: NinjaAutomationExecutionContext,
): NinjaAutomationExecution[] {
  return workflows
    .filter(validateNinjaWorkflow)
    .map((workflow) => {
      const result = evaluateNinjaAutomation(workflow, event);
      return {
        ...result,
        eventId: context.eventId,
        occurredAt: context.occurredAt,
        status: result.matched ? "prepared" : "skipped",
      };
    });
}
