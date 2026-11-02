import { describe, expect, it } from "vitest";
import { navigationRegistry, tabHref, tabStatus, moduleHref } from "./navigation-registry";

// Routes whose data tables do not exist yet. Automations, experiments and custom funnels got their
// tables on 02/11/2026 and left this list.
const BLOCKED_ROUTES: string[] = [];

describe("automação liberada com tabelas reais", () => {
  it("Automações, Funis, Experimentos, Mensagens do CRM e Fila abrem telas próprias", () => {
    const m = navigationRegistry.find((x) => x.id === "automation")!;
    const tab = (id: string) => m.tabs!.find((t) => t.id === id)!;
    expect(tabHref(m, tab("automacoes"))).toBe("/automation");
    expect(tabHref(m, tab("funil"))).toBe("/meus-funis");
    expect(tabHref(m, tab("experimentos"))).toBe("/experiments");
    expect(tabHref(m, tab("fila"))).toBe("/fila-publicacao");
    expect(tabHref(m, tab("crm"))).toBe("/crm-mensagens");
  });
});

describe("registro de módulos", () => {
  it("cada aba ativa de um espaço abre uma tela diferente (sem abas falsas repetidas)", () => {
    for (const module of navigationRegistry) {
      const live = (module.tabs ?? []).filter((t) => tabStatus(module, t) !== "soon").map((t) => t.to);
      expect(new Set(live).size, module.id).toBe(live.length);
    }
  });

  it("telas cujas tabelas ainda não existem aparecem como Em breve", () => {
    for (const module of navigationRegistry) {
      expect(BLOCKED_ROUTES).not.toContain(module.status === "soon" ? undefined : module.to);
      for (const tab of module.tabs ?? []) {
        if (tab.to && BLOCKED_ROUTES.includes(tab.to)) expect(tabStatus(module, tab)).toBe("soon");
      }
    }
  });

  it("itens Em breve abrem a página explicativa e têm explicação", () => {
    for (const module of navigationRegistry) {
      if (module.status === "soon") {
        expect(moduleHref(module)).toBe(`/em-breve/${module.id}`);
        expect(module.soonNote).toBeTruthy();
      }
      for (const tab of module.tabs ?? []) {
        if (tabStatus(module, tab) === "soon") {
          expect(tabHref(module, tab)).toBe(`/em-breve/${module.id}?aba=${tab.id}`);
          expect(tab.soonNote, `${module.id}/${tab.id}`).toBeTruthy();
        }
      }
    }
  });
});
