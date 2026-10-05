import { describe, expect, it } from "vitest";
import {
  executeNinjaAutomation,
  runNinjaAutomationActions,
  type NinjaAutomationExecution,
} from "./ninja-automation-engine";

describe("automation action runtime", () => {
  const execution: NinjaAutomationExecution = {
    workflowId: "wf-1",
    eventId: "evt-1",
    occurredAt: "2026-09-26T00:00:00.000Z",
    status: "prepared",
    matched: true,
    conditionsMatched: true,
    actions: [
      { type: "notify", value: "ops" },
      { type: "tag", value: "hot" },
    ],
    waitMinutes: 0,
  };

  it("fails closed when no action adapter is configured", async () => {
    const result = await runNinjaAutomationActions(execution, []);
    expect(result.status).toBe("failed");
    expect(result.executedActions).toBe(0);
  });

  it("reports success only after every configured action completes", async () => {
    const calls: string[] = [];
    const result = await runNinjaAutomationActions(execution, [
      { type: "notify", execute: async () => { calls.push("notify"); } },
      { type: "tag", execute: async () => { calls.push("tag"); } },
    ]);
    expect(result).toEqual({ status: "success", executedActions: 2 });
    expect(calls).toEqual(["notify", "tag"]);
  });

  it("keeps action execution explicit rather than implicit", () => {
    const result = executeNinjaAutomation([], { type: "lead_stage_changed", to: "won" }, {
      eventId: "evt-1",
      occurredAt: "2026-09-26T00:00:00.000Z",
    });
    expect(result).toEqual([]);
  });
});


describe("automation safety gates", () => {
  const messageExecution: NinjaAutomationExecution = {
    workflowId: "wf-message",
    eventId: "evt-message",
    occurredAt: "2026-09-26T00:00:00.000Z",
    status: "prepared",
    matched: true,
    conditionsMatched: true,
    actions: [{ type: "send_message", channel: "whatsapp", value: "Oferta" }],
    waitMinutes: 0,
  };

  it("blocks message execution without channel opt-in", async () => {
    const result = await runNinjaAutomationActions(messageExecution, [
      { type: "send_message", execute: async () => {} },
    ]);
    expect(result).toMatchObject({ status: "failed", executedActions: 0, error: "consent_required" });
  });

  it("blocks first money execution without human confirmation", async () => {
    const execution: NinjaAutomationExecution = {
      ...messageExecution,
      actions: [{ type: "spend_money", value: "Campanha" }],
    };
    const result = await runNinjaAutomationActions(execution, [
      { type: "spend_money", execute: async () => {} },
    ]);
    expect(result).toMatchObject({ status: "failed", executedActions: 0, error: "human_confirmation_required" });
  });

  it("allows a consented message after human confirmation for bulk sending", async () => {
    const result = await runNinjaAutomationActions(messageExecution, [
      { type: "send_message", execute: async () => {} },
    ], {
      consent: { whatsappOptInAt: "2026-09-26T00:00:00.000Z" },
      isBulkMessage: true,
      humanConfirmed: true,
    });
    expect(result).toEqual({ status: "success", executedActions: 1 });
  });
});
