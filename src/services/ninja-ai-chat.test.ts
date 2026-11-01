import { describe, expect, it } from "vitest";
import { chatErrorMessage, chatInstructions, cleanUserText, hasVisibleText, MAX_HISTORY, MAX_USER_TEXT, rowsToMessages } from "./ninja-ai-chat";

describe("Ninja AI conversa", () => {
  it("só aceita mensagens de usuário e assistente com partes válidas", () => {
    const msgs = rowsToMessages([
      { message_id: "a", role: "user", parts: [{ type: "text", text: "oi" }] },
      { message_id: "b", role: "system", parts: [{ type: "text", text: "x" }] },
      { message_id: "c", role: "assistant", parts: [] },
      { message_id: "d", role: "assistant", parts: "quebrado" },
      { message_id: "e", role: "assistant", parts: [{ type: "text", text: "olá" }, null, { foo: 1 }] },
    ]);
    expect(msgs.map((m) => m.id)).toEqual(["a", "e"]);
    expect(msgs[1].parts).toHaveLength(1);
  });

  it("mantém só as últimas mensagens do histórico", () => {
    const rows = Array.from({ length: MAX_HISTORY + 5 }, (_, i) => ({ message_id: `m${i}`, role: "user", parts: [{ type: "text", text: String(i) }] }));
    const msgs = rowsToMessages(rows);
    expect(msgs).toHaveLength(MAX_HISTORY);
    expect(msgs[0].id).toBe("m5");
  });

  it("limpa e limita o texto do usuário", () => {
    expect(cleanUserText("   ")).toBeNull();
    expect(cleanUserText("  oi  ")).toBe("oi");
    expect(cleanUserText("a".repeat(MAX_USER_TEXT + 50))?.length).toBe(MAX_USER_TEXT);
  });

  it("resposta sem texto visível não é salva", () => {
    expect(hasVisibleText([{ type: "reasoning", text: "pensando" }])).toBe(false);
    expect(hasVisibleText([{ type: "text", text: "  " }])).toBe(false);
    expect(hasVisibleText([{ type: "text", text: "Resposta" }])).toBe(true);
  });

  it("instruções levam os fatos numerados com fonte e proíbem inventar números", () => {
    const txt = chatInstructions({ facts: [{ id: "F1", label: "Receita", value: "R$ 100,00", source: "Pedidos pagos" }], gaps: ["Nenhuma campanha registrada."], currency: "BRL", sufficient: true }, "últimos 30 dias");
    expect(txt).toContain("F1 | Receita: R$ 100,00 (fonte: Pedidos pagos)");
    expect(txt).toContain("Nenhuma campanha registrada.");
    expect(txt).toContain("Nunca invente números");
  });

  it("sem fatos, deixa claro que não há dados", () => {
    expect(chatInstructions({ facts: [], gaps: [], currency: null, sufficient: false }, "x")).toContain("(nenhum fato disponível)");
  });

  it("erros da IA viram mensagens claras", () => {
    expect(chatErrorMessage(402)).toContain("créditos");
    expect(chatErrorMessage(429)).toContain("Espere");
    expect(chatErrorMessage(500)).toContain("Tente de novo");
  });
});
