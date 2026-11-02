import { describe, expect, it } from "vitest";
import { dailyCap, parseMoneyToCents, readiness, splitCountries, validateStep, type DraftForm } from "./campaign-wizard";

const f: DraftForm = {
  name: "Curso novembro", channel: "meta", objective: "sales", product_id: null, landing_url: "https://site.com/curso",
  countries: "br, pt", daily_budget: "50,00", currency: "BRL", audience_note: "", keywords: "", headlines: "Aprenda em 30 dias", descriptions: "",
};

describe("campaign wizard", () => {
  it("orçamento acima do teto diário é recusado", () => {
    expect(validateStep("orcamento", f, 4000).daily_budget).toContain("teto");
    expect(validateStep("orcamento", f, 5000).daily_budget).toBeUndefined();
    expect(validateStep("orcamento", f, null).daily_budget).toBeUndefined();
  });

  it("menor teto entre as travas do projeto vale", () => {
    expect(dailyCap([{ max_daily_budget_cents: 10000, max_daily_spend_cents: 8000 }, { max_daily_budget_cents: null, max_daily_spend_cents: 9000 }])).toBe(8000);
    expect(dailyCap([])).toBeNull();
  });

  it("converte dinheiro e países", () => {
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
    expect(parseMoneyToCents("0")).toBeNull();
    expect(splitCountries("br, PT xx1 br")).toEqual(["BR", "PT"]);
  });

  it("Google exige 3 títulos de até 30 caracteres, 2 descrições e palavras-chave", () => {
    const g = { ...f, channel: "google" as const };
    const e = validateStep("anuncio", g, null);
    expect(e.headlines).toBeDefined();
    expect(e.descriptions).toBeDefined();
    expect(e.keywords).toBeDefined();
    expect(validateStep("anuncio", { ...g, headlines: "Curso A\nCurso B\nCurso C", descriptions: "Desc 1\nDesc 2", keywords: "curso" }, null)).toEqual({});
  });

  it("pronto só com todas as etapas válidas e previsão feita", () => {
    expect(readiness(f, null, false)).toEqual({ ready: false, missing: ["Previsão de qualidade"] });
    expect(readiness(f, null, true).ready).toBe(true);
    expect(readiness({ ...f, landing_url: "http://site.com" }, null, true).missing).toContain("Produto e página");
  });
});
