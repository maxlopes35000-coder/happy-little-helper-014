import { describe, expect, it } from "vitest";
import { normalizeSourceUrl, opportunityFreshness, refreshSummary, takeVisible } from "./opportunity-freshness";

const now = Date.parse("2026-12-03T12:00:00Z");

describe("frescor das oportunidades", () => {
  it("observação recente da fonte é ATUALIZADO", () => {
    expect(opportunityFreshness({ origin: "OBSERVADO", observedAt: "2026-12-03T06:00:00Z" }, now).state).toBe("ATUALIZADO");
  });
  it("observação antiga nunca aparece como recém-descoberta", () => {
    expect(opportunityFreshness({ origin: "OBSERVADO", observedAt: "2026-11-25T12:00:00Z" }, now).state).toBe("DESATUALIZADO");
  });
  it("modelo ou ideia sem fonte fica AGUARDANDO FONTE", () => {
    expect(opportunityFreshness({ origin: "SUGESTÃO DE CRIAÇÃO" }, now).state).toBe("AGUARDANDO_FONTE");
    expect(opportunityFreshness({ origin: "HIPÓTESE", observedAt: "2026-12-03T11:00:00Z" }, now).state).toBe("AGUARDANDO_FONTE");
  });
});

describe("resumo da atualização", () => {
  const ok = (label: string) => ({ id: label, label, ok: true, rows: 1 });
  const fail = (label: string) => ({ id: label, label, ok: false, rows: 0 });
  it("todas as fontes responderam → ATUALIZADO", () => {
    expect(refreshSummary([ok("Radar"), ok("Ideias")]).state).toBe("ATUALIZADO");
  });
  it("uma fonte falhou → PARCIAL, com a fonte que falhou listada", () => {
    const r = refreshSummary([ok("Ideias"), fail("Radar")]);
    expect(r.state).toBe("PARCIAL");
    expect(r.failed).toEqual(["Radar"]);
  });
  it("todas falharam → FALHA; nenhuma lida → AGUARDANDO FONTE", () => {
    expect(refreshSummary([fail("Radar")]).state).toBe("FALHA");
    expect(refreshSummary([]).state).toBe("AGUARDANDO_FONTE");
  });
});

describe("ver outras oportunidades", () => {
  const items = Array.from({ length: 50 }, (_, i) => i);
  it("cada clique mostra novas oportunidades sem repetir as anteriores", () => {
    const first = takeVisible(items, 24);
    const second = takeVisible(items, first.nextVisible);
    expect(first.items).toHaveLength(24);
    expect(second.items.slice(0, 24)).toEqual(first.items);
    expect(new Set(second.items).size).toBe(second.items.length);
    expect(second.remaining).toBe(2);
  });
});

describe("URL de origem", () => {
  it("mesma página com rastreio diferente conta como uma só", () => {
    expect(normalizeSourceUrl("https://www.hotmart.com/p/abc/?utm_source=x")).toBe(normalizeSourceUrl("https://hotmart.com/p/abc"));
  });
  it("URL inválida não vira chave", () => {
    expect(normalizeSourceUrl("não é url")).toBeNull();
  });
});
