import {
  executeNinjaAutomation,
  type NinjaAutomationExecution,
  type NinjaAutomationWorkflow,
} from "./ninja-automation-engine";
import {
  createCrmStageChange,
  moveLeadToStage,
  type NinjaCrmLead,
  type NinjaLeadStage,
} from "./ninja-crm-engine";
import { buildNinjaFunnelSnapshot, type NinjaFunnelSnapshot } from "./ninja-funnel-engine";

export type NinjaOperationResult = {
  lead: NinjaCrmLead;
  executions: NinjaAutomationExecution[];
  funnel: NinjaFunnelSnapshot;
};

export function processNinjaLeadStageChange(input: {
  lead: NinjaCrmLead;
  to: NinjaLeadStage;
  leads: NinjaCrmLead[];
  workflows: NinjaAutomationWorkflow[];
  eventId: string;
  occurredAt?: string;
}): NinjaOperationResult {
  const occurredAt = input.occurredAt ?? new Date().toISOString();
  const change = createCrmStageChange(input.lead, input.to, occurredAt);
  const lead = moveLeadToStage(input.lead, input.to, occurredAt);
  const executions = executeNinjaAutomation(
    input.workflows,
    { type: "lead_stage_changed", from: change.from, to: change.to },
    { eventId: input.eventId, occurredAt },
  );
  const leads = input.leads.map((item) => (item.id === lead.id ? lead : item));
  return {
    lead,
    executions,
    funnel: buildNinjaFunnelSnapshot(leads),
  };
}
