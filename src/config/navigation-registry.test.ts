import { describe, expect, it } from "vitest";
import { navigationRegistry, tabHref, tabStatus, moduleHref } from "./navigation-registry";

// Routes whose data tables do not exist yet (CRM, API keys, audit/fraud, experiments, support).
const BLOCKED_ROUTES = ["/crm", "/funnels", "/experiments", "/api-keys", "/help", "/automation"];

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
