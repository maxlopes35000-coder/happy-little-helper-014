import { describe, expect, it } from "vitest";
import { factoryEngines, factoryLinks, usageSummary } from "./promax-factory-infra";

describe("PROMAX AI Factory F/G", () => {
  it("vídeo, narração e edição ficam sempre desligados (sem créditos Lovable)", () => {
    const e = factoryEngines({ groq: true, cloudflare: true });
    for (const id of ["video", "narracao", "edicao"]) expect(e.find((x) => x.id === id)?.state).toBe("desligado");
  });
  it("imagem exige Cloudflare; texto aceita qualquer um dos dois", () => {
    const e = factoryEngines({ groq: true, cloudflare: false });
    expect(e.find((x) => x.id === "imagem")?.state).toBe("sem chave");
    expect(e.find((x) => x.id === "texto")?.state).toBe("pronto");
  });
  it("uso conta só os últimos 30 dias e custa zero", () => {
    const now = new Date("2026-11-18T00:00:00Z");
    const s = usageSummary([{ created_at: "2026-11-10T00:00:00Z", mode: "gerar" }, { created_at: "2026-09-01T00:00:00Z", mode: "gerar" }], now);
    expect(s.total).toBe(1);
    expect(s.cost).toContain("R$ 0");
  });
  it("links usam o país do brief", () => {
    expect(factoryLinks({ pais_idioma: "Brasil, português" })[0]!.why).toContain("Brasil");
  });
});
