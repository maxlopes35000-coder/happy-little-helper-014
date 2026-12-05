import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AGENT_ADAPTERS, AGENT_ROLES, ECO_MODULES, agentAvailability, canClaimFiles, countStatuses, moduleStatus, suggestAgents,
  type EcoModule, type EcoSignals,
} from "./developer-ecosystem";

const base: EcoSignals = { githubBrain: "conectado", secretsPresent: [] };
const mod = (over: Partial<EcoModule>): EcoModule => ({ id: "x", name: "X", purpose: "", reuses: [], implemented: ["a"], missing: [], tests: ["t"], dependsOn: "nada", phase: 3, ...over });

describe("Developer Ecosystem — status", () => {
  it("são exatamente os 10 módulos pedidos, com ids únicos", () => {
    expect(ECO_MODULES).toHaveLength(10);
    expect(new Set(ECO_MODULES.map((m) => m.id)).size).toBe(10);
  });
  it("sem nada implementado é VERMELHO; implementado sem teste é CINZA", () => {
    expect(moduleStatus(mod({ implemented: [] }), base).status).toBe("vermelho");
    expect(moduleStatus(mod({ tests: [] }), base).status).toBe("cinza");
  });
  it("dependente do GitHub: não verificado = CINZA, não conectado = AMARELO, nunca VERDE sem conexão", () => {
    const m = mod({ dependsOn: "github_brain" });
    expect(moduleStatus(m, { ...base, githubBrain: "nao_verificado" }).status).toBe("cinza");
    expect(moduleStatus(m, { ...base, githubBrain: "nao_conectado" }).status).toBe("amarelo");
    expect(moduleStatus(m, base).status).toBe("verde");
    expect(moduleStatus(mod({ dependsOn: "github_brain", missing: ["b"] }), base).status).toBe("amarelo");
  });
  it("conexão externa nunca fica VERDE, mesmo completa", () => {
    expect(moduleStatus(mod({ dependsOn: "externo" }), base).status).toBe("amarelo");
  });
  it("Graphify permanece ausente e Learning Hub fica parcial até sincronização", () => {
    const byId = Object.fromEntries(ECO_MODULES.map((m) => [m.id, moduleStatus(m, base).status]));
    expect(byId["graphify"]).toBe("vermelho");
    expect(byId["learning"]).toBe("amarelo");
  });
  it("contagem soma os 10 módulos", () => {
    const c = countStatuses(base);
    expect(c.verde + c.amarelo + c.vermelho + c.cinza).toBe(10);
  });
  it("todo teste citado como evidência existe", () => {
    for (const m of ECO_MODULES) for (const f of m.tests) expect(existsSync(f), `${m.id}: ${f}`).toBe(true);
  });
});

describe("Developer Ecosystem — agentes", () => {
  const groq = AGENT_ADAPTERS.find((a) => a.id === "groq")!;
  const codex = AGENT_ADAPTERS.find((a) => a.id === "codex")!;
  it("chave presente não é 'conectado': nunca VERDE sem teste", () => {
    expect(agentAvailability(groq, ["GROQ_API_KEY"]).status).toBe("amarelo");
    expect(agentAvailability(groq, null).status).toBe("cinza");
    expect(agentAvailability(codex, ["GROQ_API_KEY"]).status).toBe("amarelo");
  });
  it("só provedores privados recebem código do repositório", () => {
    for (const a of AGENT_ADAPTERS) if (a.mayReceiveCode) expect(["groq", "cloudflare"]).toContain(a.id);
  });
  it("sugestão respeita capacidade e só marca pronto quem tem todas as chaves", () => {
    const arquiteto = AGENT_ROLES.find((r) => r.id === "arquiteto")!;
    const s = suggestAgents(arquiteto, ["GROQ_API_KEY", "CLOUDFLARE_ACCOUNT_ID"]);
    expect(s.ready.map((a) => a.id)).toEqual(["groq"]);
    expect(s.assisted.every((a) => a.capabilities.includes("arquitetura"))).toBe(true);
    expect(suggestAgents(arquiteto, null).ready).toEqual([]);
    const otimizador = AGENT_ROLES.find((r) => r.id === "otimizador")!;
    expect(suggestAgents(otimizador, ["GROQ_API_KEY"]).ready).toEqual([]);
  });
  it("dois agentes não mexem nos mesmos arquivos ao mesmo tempo", () => {
    const active = [{ agentId: "codex", paths: ["src/services"] }];
    expect(canClaimFiles(active, "claude_code", ["src/services/a.ts"])).toBe(false);
    expect(canClaimFiles(active, "claude_code", ["src/routes/a.tsx"])).toBe(true);
    expect(canClaimFiles(active, "codex", ["src/services/a.ts"])).toBe(true);
    expect(canClaimFiles(active, "claude_code", ["src/servicesX/a.ts"])).toBe(true);
  });
});
