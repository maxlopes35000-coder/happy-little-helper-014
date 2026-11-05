import { describe, expect, it } from "vitest";
import { analyzeOpportunity, breakEvenConversion, type AnalysisInput } from "./product-intelligence";

const base: AnalysisInput = {
  path: "original",
  rightsCanSell: false,
  rightsReasons: [],
  demand: { avgMonthlySearches: 5000, trend: "alta", competition: "média", lowBidCents: 50, highBidCents: 150, bidCurrency: "BRL", term: "planilha financeira", country: "BR", collectedAt: "2026-11-04T00:00:00Z", radarSignals: 3, radarCountries: ["BR"] },
  competition: { competitorsObserved: 6, priceMinCents: 1990, priceMaxCents: 9700, priceCurrency: "BRL", positioning: null, differentiation: null },
  audience: { buyer: null, problem: "Organizar as contas", transformation: null, objections: [], questions: [], benefits: [], language: null, origin: "usuario" },
  economics: { mode: "own", currency: "BRL", priceCents: 4700, productCostCents: 0, commissionPct: null, shippingCents: null, paymentFeePct: 5, paymentFeeFixedCents: null, taxPct: 6, refundRatePct: null, otherCostsCents: null },
  riskCapCents: 30000,
  ownTraffic: null,
};

describe("product intelligence", () => {
  it("resale without proven rights is not recommended and points to an original product", () => {
    const r = analyzeOpportunity({ ...base, path: "revenda", rightsCanSell: false });
    expect(r.verdict).toBe("nao_recomendado");
    expect(r.nextStep).toMatch(/original/);
  });

  it("asks for more data when there is no demand signal", () => {
    const r = analyzeOpportunity({ ...base, demand: { ...base.demand, avgMonthlySearches: null, trend: null, radarSignals: 0 } });
    expect(r.verdict).toBe("mais_dados");
    expect(r.evidence.some((e) => e.kind === "indisponivel" && e.value === "DADO NÃO DISPONÍVEL")).toBe(true);
  });

  it("strong demand, margin and mapped competition is promising", () => {
    const r = analyzeOpportunity(base);
    expect(r.verdict).toBe("promissora");
    expect(r.scenarios.map((s) => s.priceCents)).toEqual([3760, 4700, 5640]);
  });

  it("negative margin is not recommended", () => {
    const r = analyzeOpportunity({ ...base, economics: { ...base.economics, productCostCents: 5000 } });
    expect(r.verdict).toBe("nao_recomendado");
  });

  it("margin under 20% is high risk", () => {
    const r = analyzeOpportunity({ ...base, economics: { ...base.economics, productCostCents: 3500 } });
    expect(r.verdict).toBe("risco_elevado");
  });

  it("test budget never exceeds the risk cap", () => {
    const r = analyzeOpportunity({ ...base, riskCapCents: 5000 });
    expect(r.suggestedTestBudgetCents).toBe(5000);
  });

  it("does not compute break-even conversion across currencies", () => {
    const r = analyzeOpportunity({ ...base, demand: { ...base.demand, bidCurrency: "USD" } });
    expect(r.breakEvenConversionPct).toBeNull();
  });

  it("break-even conversion is bid divided by contribution", () => {
    expect(breakEvenConversion(1000, 50)).toBe(5);
    expect(breakEvenConversion(0, 50)).toBeNull();
  });
});
