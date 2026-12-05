import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS } from "./developer-ecosystem";
import { DEV_SPECIALISTS, specialistAvailability } from "./dev-specialists";

describe("Especialistas de engenharia", () => {
  it("são os 9 pedidos, com ids únicos e ferramentas existentes", () => {
    expect(DEV_SPECIALISTS).toHaveLength(9);
    expect(new Set(DEV_SPECIALISTS.map((s) => s.id)).size).toBe(9);
    const ids = new Set(AGENT_ADAPTERS.map((a) => a.id));
    for (const s of DEV_SPECIALISTS) for (const t of s.tools) expect(ids.has(t)).toBe(true);
  });
  it("nenhum especialista aparece como operacional (verde) sem executor real", () => {
    for (const s of DEV_SPECIALISTS) expect(specialistAvailability(s).status).not.toBe("verde");
    expect(specialistAvailability({ ...DEV_SPECIALISTS[0]!, hasExecutor: true }).status).toBe("cinza");
  });
  it("sem ferramenta conhecida fica vermelho", () => {
    expect(specialistAvailability({ ...DEV_SPECIALISTS[0]!, tools: ["inexistente"] }).status).toBe("vermelho");
  });
  it("banco de dados exige aprovação para aplicar migração", () => {
    expect(DEV_SPECIALISTS.find((s) => s.id === "banco")?.needsApproval).toContain("Aplicar migração");
  });
});
