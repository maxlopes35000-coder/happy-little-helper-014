import { describe, expect, it } from "vitest";
import { assertAiToolAllowed, authorizeAiToolCall, buildNinjaScore, dispatchAiToolCall, sanitizePrompt, aiCostStatus } from "./ninja-governance";

describe("C10 governance", () => {
  it("expõe fórmula, fatores e rótulo da fonte", () => {
    const r = buildNinjaScore({
      revenueCents: 10000, spendCents: 5000, roas: 2, conversionRate: 5, refundRate: 2, events: 20,
      periodLabel: "01/10/2026 00:00 → 04/10/2026 23:59", dataLabel: "OBSERVADO",
    });
    expect(r.formula).toContain("30%");
    expect(r.factors).toHaveLength(5);
    expect(r.label).toBe("OBSERVADO");
  });

  it("bloqueia tool fora da allowlist e permite apenas tool registrada", async () => {
    expect(assertAiToolAllowed("send_whatsapp")).toBe(false);
    expect(authorizeAiToolCall("send_whatsapp").allowed).toBe(false);
    expect(authorizeAiToolCall("read_metrics").allowed).toBe(true);
    await expect(dispatchAiToolCall({ tool: "send_whatsapp", args: {} }, {})).rejects.toThrow("ai_tool_not_allowlisted");
  });

  it("sanitiza segredo e dados de cartão antes do prompt", () => {
    const sanitized = sanitizePrompt("api_key=abc123 password=secret access_token=xyz 4111111111111111");
    expect(sanitized).not.toContain("abc123");
    expect(sanitized).not.toContain("secret");
    expect(sanitized).not.toContain("xyz");
    expect(sanitized).not.toContain("4111111111111111");
  });

  it("sinaliza custo sem inventar consumo", () => {
    expect(aiCostStatus(0, 1000, 80).status).toBe("OK");
    expect(aiCostStatus(900, 1000, 80).status).toBe("WARNING");
    expect(aiCostStatus(1000, 1000, 80).status).toBe("BLOCKED");
    expect(aiCostStatus(0, 0, 80).status).toBe("UNCONFIGURED");
  });
});
