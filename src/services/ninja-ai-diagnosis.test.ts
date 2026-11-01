import { describe, expect, it } from "vitest";
import { buildDiagnosisFacts, validateDiagnosis, type DiagnosisOrder, type DiagnosisCampaign } from "./ninja-ai-diagnosis";

const order = (o: Partial<DiagnosisOrder>): DiagnosisOrder => ({ amount_cents: 10000, fee_cents: 0, status: "paid", currency: "BRL", data_kind: "OBSERVED", ...o });
const camp = (c: Partial<DiagnosisCampaign>): DiagnosisCampaign => ({ name: "C", channel: "meta", spend_cents: 0, clicks: 0, impressions: 0, conversions: 0, data_kind: "OBSERVED", ...c });
const find = (facts: { label: string; value: string }[], label: string) => facts.find((f) => f.label === label)?.value;

describe("diagnosis facts", () => {
  it("is not sufficient without paid orders or ad activity, so the AI is not called", () => {
    const r = buildDiagnosisFacts({ periodLabel: "7 dias", orders: [], campaigns: [], products: [] });
    expect(r.sufficient).toBe(false);
    expect(r.facts).toEqual([]);
  });
  it("leaves demo rows out of every number", () => {
    const r = buildDiagnosisFacts({ periodLabel: "7 dias", orders: [order({}), order({ data_kind: "DEMO", amount_cents: 999999 })], campaigns: [], products: [] });
    expect(find(r.facts, "Pedidos pagos")).toBe("1");
    expect(r.gaps.some((g) => g.includes("demonstração"))).toBe(true);
  });
  it("counts revenue only in the main currency, never converting", () => {
    const r = buildDiagnosisFacts({ periodLabel: "30 dias", orders: [order({}), order({}), order({ currency: "USD", amount_cents: 5000 })], campaigns: [], products: [] });
    expect(r.currency).toBe("BRL");
    expect(find(r.facts, "Receita")).toContain("200,00");
    expect(r.gaps.some((g) => g.includes("sem conversão"))).toBe(true);
  });
  it("computes ROAS only when both revenue and spend exist", () => {
    const withSpend = buildDiagnosisFacts({ periodLabel: "7 dias", orders: [order({ amount_cents: 30000 })], campaigns: [camp({ spend_cents: 10000 })], products: [] });
    const noSpend = buildDiagnosisFacts({ periodLabel: "7 dias", orders: [order({})], campaigns: [camp({})], products: [] });
    expect(find(withSpend.facts, "ROAS do período")).toBe("3,00x");
    expect(find(noSpend.facts, "ROAS do período")).toBeUndefined();
  });
  it("numbers facts sequentially as F1, F2…", () => {
    const r = buildDiagnosisFacts({ periodLabel: "7 dias", orders: [order({})], campaigns: [], products: [] });
    expect(r.facts.map((f) => f.id).slice(0, 3)).toEqual(["F1", "F2", "F3"]);
  });
});

describe("diagnosis validation", () => {
  it("drops findings and steps that cite no real fact", () => {
    const d = validateDiagnosis({
      summary: "Resumo",
      findings: [
        { title: "Com fonte", detail: "ok", tone: "positivo", fact_ids: ["F1", "F99"] },
        { title: "Sem fonte", detail: "inventado", tone: "risco", fact_ids: ["F99"] },
      ],
      next_steps: [{ action: "Fazer algo", reason: "x", fact_ids: [] }],
      missing_data: [],
    }, ["F1", "F2"]);
    expect(d?.findings).toEqual([{ title: "Com fonte", detail: "ok", tone: "positivo", factIds: ["F1"] }]);
    expect(d?.nextSteps).toEqual([]);
  });
  it("rejects output that is not an object", () => {
    expect(validateDiagnosis("texto solto", ["F1"])).toBeNull();
  });
});
