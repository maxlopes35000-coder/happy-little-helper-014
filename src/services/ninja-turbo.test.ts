import { describe, expect, it } from "vitest";
import { navigationRegistry } from "@/config/navigation-registry";
import { canTurboExecute, TURBO_AGENTS, filterTurboAgents, turboActivity, turboReadCoverage } from "./ninja-turbo";
import type { ActivityEvent } from "./activity-feed";

describe("NINJA TURBO: operação guiada e proveniência", () => {
  it("define as dez responsabilidades sem inventar execução autônoma", () => {
    expect(TURBO_AGENTS).toHaveLength(10);
    expect(new Set(TURBO_AGENTS.map((a) => a.id)).size).toBe(10);
    for (const agent of TURBO_AGENTS) {
      expect(agent.execution).toBe("guided");
      expect(agent.tools.length).toBeGreaterThan(0);
      expect(agent.sources.length).toBeGreaterThan(0);
      expect(agent.limit.length).toBeGreaterThan(0);
    }
  });
  it("não permite gasto, publicação ou outra execução mesmo com aprovação", () => {
    for (const agent of TURBO_AGENTS) {
      expect(canTurboExecute(agent.id, true)).toBe(false);
      expect(canTurboExecute(agent.id, false)).toBe(false);
    }
    expect(canTurboExecute("agente-inexistente", true)).toBe(false);
  });
  it("reutiliza apenas ferramentas presentes no registro de navegação", () => {
    const paths = new Set(navigationRegistry.flatMap((module) => [module.to, ...(module.tabs ?? []).map((tab) => tab.to)]).filter(Boolean).map((to) => to?.split("?")[0]));
    for (const agent of TURBO_AGENTS) for (const tool of agent.tools) expect(paths.has(tool.href.split("?")[0]), tool.href).toBe(true);
  });
  it("falha de leitura não vira zero nem cobertura completa", () => {
    expect(turboReadCoverage([]).state).toBe("unverified");
    expect(turboReadCoverage([{ ok: true, capped: false }, { ok: false, capped: false }]).state).toBe("partial");
    expect(turboReadCoverage([{ ok: true, capped: true }])).toEqual({ state: "observed", capped: true });
  });
  it("separa atividade operacional de vendas e elimina duplicação", () => {
    const event: ActivityEvent = { id: "creator-a", at: "2026-12-01T00:00:00Z", category: "criativos", title: "Projeto", detail: null, source: "Projetos do editor", href: "/creator" };
    expect(turboActivity([event, event, { ...event, id: "order-a", category: "vendas" }, { ...event, id: "invalid", at: "inválida" }])).toEqual([event]);
  });
  it("permite localizar setor e responsabilidade sem acentos", () => {
    expect(filterTurboAgents("criacao").map((a) => a.id)).toContain("creative");
    expect(filterTurboAgents("inexistente")).toEqual([]);
  });
});