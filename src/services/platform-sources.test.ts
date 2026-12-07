import { describe, expect, it } from "vitest";
import { INTEGRATIONS } from "@/config/integrations";
import { connectionMethod } from "./connection-method";

const ids = ["exa", "ninja-ai"];

describe("fontes automáticas da plataforma", () => {
  it("entram no catálogo sem exigir chave do usuário", () => {
    for (const id of ids) {
      const item = INTEGRATIONS.find((entry) => entry.id === id);
      expect(item, id).toBeDefined();
      expect(item?.auth).toBe("none");
      expect(item?.status).not.toBe("soon");
    }
  });

  it("são apresentadas como fonte pública, nunca como login ou chave", () => {
    for (const id of ids) {
      const item = INTEGRATIONS.find((entry) => entry.id === id);
      const method = connectionMethod({ integration: item });
      expect(method.kind).toBe("public");
      expect(method.canAuthorize).toBe(false);
    }
  });

  it("não pedem credencial em nenhum passo", () => {
    for (const id of ids) {
      const item = INTEGRATIONS.find((entry) => entry.id === id);
      const method = connectionMethod({ integration: item });
      for (const step of method.steps) {
        expect(step.toLowerCase()).not.toContain("cole");
        expect(step.toLowerCase()).not.toContain("token");
      }
    }
  });
});
