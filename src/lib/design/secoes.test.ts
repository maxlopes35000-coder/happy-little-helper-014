import { describe, it, expect } from "vitest";
import { secaoDe } from "./secoes";

describe("secaoDe", () => {
  it("usa o módulo do menu", () => {
    expect(secaoDe("/campaigns", "campaigns")).toBe("campanhas");
    expect(secaoDe("/radar", "radar")).toBe("radar");
    expect(secaoDe("/seo-auto", "seo")).toBe("sites");
    expect(secaoDe("/conversa-ia", "ai")).toBe("ninja");
  });
  it("rotas de sistema sem módulo viram sistema", () => {
    expect(secaoDe("/vpn-ninja")).toBe("sistema");
    expect(secaoDe("/caixa-ninja")).toBe("sistema");
  });
  it("prefixo da rota vence o módulo", () => {
    expect(secaoDe("/oferta/abc", "overview")).toBe("oferta");
  });
  it("sem nada conhecido cai em visao", () => {
    expect(secaoDe("/qualquer")).toBe("visao");
  });
});
