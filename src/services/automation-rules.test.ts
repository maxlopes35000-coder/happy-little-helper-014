import { describe, expect, it } from "vitest";
import { describeRule, needsApproval, summarizeRuns, validateRule, type RuleInput } from "./automation-rules";

const base: RuleInput = { name: "Etiqueta de compradores", trigger_type: "order_paid", trigger_stage: null, condition_source: null, action_type: "add_tag", action_value: "comprador", requires_approval: false };

describe("automation rules", () => {
  it("mensagem sempre espera aprovação, mesmo se a pessoa desmarcar", () => {
    expect(needsApproval("send_message", false)).toBe(true);
    expect(validateRule({ ...base, action_type: "send_message", action_value: "Oi!" }).value.requires_approval).toBe(true);
  });

  it("ação de baixo risco roda sozinha quando não pediu aprovação", () => {
    expect(needsApproval("add_tag", false)).toBe(false);
    expect(needsApproval("add_tag", true)).toBe(true);
  });

  it("etiqueta acima de 40 caracteres é recusada", () => {
    expect(validateRule({ ...base, action_value: "x".repeat(41) }).ok).toBe(false);
    expect(validateRule({ ...base, action_value: "x".repeat(40) }).ok).toBe(true);
  });

  it("mudar para a mesma etapa do gatilho é recusado (evita laço)", () => {
    const r = validateRule({ ...base, trigger_type: "contact_stage_changed", trigger_stage: "won", action_type: "set_stage", action_value: "won" });
    expect(r.ok).toBe(false);
  });

  it("etapa do gatilho só vale para mudança de etapa; origem vira minúscula", () => {
    const r = validateRule({ ...base, trigger_stage: "won", condition_source: "  Instagram " });
    expect(r.value.trigger_stage).toBeNull();
    expect(r.value.condition_source).toBe("instagram");
  });

  it("descreve a regra em português", () => {
    expect(describeRule(base)).toBe('Quando uma venda é paga: adicionar etiqueta "comprador" — automático.');
  });

  it("conta execuções por situação", () => {
    expect(summarizeRuns([{ status: "executed" }, { status: "executed" }, { status: "pending_approval" }])).toMatchObject({ executed: 2, pending_approval: 1, failed: 0 });
  });
});
