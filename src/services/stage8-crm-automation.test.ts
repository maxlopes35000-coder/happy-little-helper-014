import { describe, expect, it } from "vitest";
import {
  executeNinjaAutomation,
  evaluateNinjaAutomation,
  validateNinjaWorkflow,
  type NinjaAutomationWorkflow,
} from "./ninja-automation-engine";
import { buildNinjaFunnelSnapshot, calculateNinjaConversion } from "./ninja-funnel-engine";

const workflow: NinjaAutomationWorkflow = {
  id: "lead-priority",
  name: "Lead prioritário",
  enabled: true,
  trigger: { type: "lead_score_reached", minimumScore: 80 },
  actions: [
    { type: "tag", value: "PRIORIDADE" },
    { type: "notify", value: "Lead prioritário" },
  ],
};

describe("Stage 8 CRM + Funnels + Automations gate", () => {
  it("keeps empty CRM state factual", () => {
    expect(buildNinjaFunnelSnapshot([])).toEqual({ totalLeads: 0, qualifiedLeads: 0, proposals: 0, won: 0, leadToWinRate: 0 });
    expect(calculateNinjaConversion(0, 0)).toBe(0);
  });

  it("matches only enabled, valid workflow conditions", () => {
    expect(validateNinjaWorkflow(workflow)).toBe(true);
    expect(evaluateNinjaAutomation(workflow, { type: "lead_score_reached", score: 79 }).matched).toBe(false);
    expect(evaluateNinjaAutomation(workflow, { type: "lead_score_reached", score: 80 }).matched).toBe(true);
  });

  it("supports IF conditions and WAIT scheduling", () => {
    const conditional: NinjaAutomationWorkflow = {
      ...workflow,
      conditions: [
        { type: "source_is", value: "meta" },
        { type: "score_at_least", value: 90 },
      ],
      wait: { minutes: 30 },
    };
    expect(evaluateNinjaAutomation(conditional, { type: "lead_score_reached", score: 95, source: "google" }).matched).toBe(false);
    const result = executeNinjaAutomation([conditional], { type: "lead_score_reached", score: 95, source: "meta" }, {
      eventId: "evt-stage8-wait",
      occurredAt: "2026-09-17T00:00:00Z",
    })[0];
    expect(result).toMatchObject({ matched: true, conditionsMatched: true, waitMinutes: 30, status: "prepared" });
    expect(result.scheduledFor).toBe("2026-09-17T00:30:00.000Z");
  });

  it("prepares deterministic actions without claiming external execution", () => {
    const result = executeNinjaAutomation([workflow], { type: "lead_score_reached", score: 95 }, {
      eventId: "evt-stage8-1",
      occurredAt: "2026-09-17T00:00:00Z",
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ workflowId: workflow.id, matched: true, status: "prepared", eventId: "evt-stage8-1" });
    expect(result[0].actions).toHaveLength(2);
  });

  it("does not prepare actions for disabled workflows", () => {
    const disabled = { ...workflow, enabled: false };
    expect(executeNinjaAutomation([disabled], { type: "lead_score_reached", score: 100 }, {
      eventId: "evt-stage8-2",
      occurredAt: "2026-09-17T00:00:00Z",
    })[0]).toMatchObject({ matched: false, status: "skipped", actions: [] });
  });
});
