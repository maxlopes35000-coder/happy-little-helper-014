import { describe, expect, it } from "vitest";
import { EVIDENCE } from "./system-diagnostics";
import { buildCapabilities, capabilities, deriveAvailability, deriveState, searchCapabilities, type CapabilityDef } from "./capability-registry";

const base: CapabilityDef = {
  id: "x.teste", name: "Teste", domain: "qualidade", description: "d", objective: "o", inputs: [], output: "r",
  dataSources: [], permission: "ver_projeto", acceptance: [], limitations: [], nextAction: { label: "ok" }, intents: [],
};

describe("central de capacidades", () => {
  it("identificadores são únicos", () => {
    const ids = capabilities.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("sem tela, a função nunca aparece como pronta", () => {
    expect(deriveState({})).toBe("planejado");
    expect(deriveState({ declared: "bloqueado" })).toBe("bloqueado");
  });

  it("rota ativa sem evidência registrada permanece parcial, nunca pronta", () => {
    expect(deriveState({ screen: "sales/assinaturas" })).toBe("parcial");
  });

  it("tela de demonstração é no máximo parcial", () => {
    const screen = "campaigns/orcamento";
    const original = EVIDENCE[screen];
    EVIDENCE[screen] = { ...original, demo: true };
    try { expect(deriveState({ screen })).toBe("parcial"); } finally { EVIDENCE[screen] = original; }
  });

  it("pronta e testada exige arquivo de teste da tela", () => {
    expect(deriveState({ screen: "radar/renda" })).toBe("implementado_testado");
    expect(deriveState({ screen: "settings/legal" })).toBe("parcial");
  });

  it("função que depende de chave externa não aparece como disponível", () => {
    expect(deriveState({ screen: "radar/renda", needs: "credenciais" })).toBe("aguardando_credenciais");
    expect(deriveAvailability("aguardando_credenciais", "credenciais")).toBe("precisa_credenciais");
    expect(deriveAvailability("planejado", undefined)).toBe("indisponivel");
  });

  it("toda função com tela aponta para uma evidência registrada", () => {
    for (const c of capabilities) if (c.screen) expect(EVIDENCE[c.screen], c.id).toBeDefined();
  });

  it("busca por frase em português encontra a função certa", () => {
    expect(searchCapabilities("Quero calcular a margem de um produto")[0]?.capability.id).toBe("produtos.margem");
    expect(searchCapabilities("Quero ganhar dinheiro oferecendo serviços")[0]?.capability.id).toBe("renda.catalogo");
    expect(searchCapabilities("xyzabc")).toEqual([]);
    expect(searchCapabilities("quero para")).toEqual([]);
  });

  it("estado não é escrito à mão: mesma definição gera o mesmo estado da tela", () => {
    const [c] = buildCapabilities([{ ...base, screen: "radar/renda" }]);
    expect(c?.state).toBe("implementado_testado");
    expect(c?.tests.length).toBeGreaterThan(0);
  });
});
