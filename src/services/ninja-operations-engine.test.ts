import { describe, expect, it } from "vitest";
import { processNinjaLeadStageChange } from "./ninja-operations-engine";
import type { NinjaCrmLead } from "./ninja-crm-engine";

const lead: NinjaCrmLead = {
  id: "lead-1", name: "Alpha", stage: "new", score: 90,
  createdAt: "2026-09-14T00:00:00Z", updatedAt: "2026-09-14T00:00:00Z",
};

describe("Ninja operations engine", () => {
  it("moves a lead and evaluates connected automation", () => {
    const result = processNinjaLeadStageChange({
      lead,
      to: "qualified",
      leads: [lead],
      workflows: [{
        id: "qualify-alert",
        name: "Qualified alert",
        enabled: true,
        trigger: { type: "lead_stage_changed", to: "qualified" },
        actions: [{ type: "notify", value: "qualified" }],
      }],
      eventId: "evt-1",
      occurredAt: "2026-09-14T01:00:00Z",
    });

    expect(result.lead.stage).toBe("qualified");
    expect(result.executions[0]?.status).toBe("prepared");
    expect(result.funnel.qualifiedLeads).toBe(1);
  });
});
