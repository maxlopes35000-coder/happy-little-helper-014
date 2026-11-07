import { describe, expect, it } from "vitest";
import { checkAgainstCaps, coolingRemainingMs, daysLeft, labHistory, needsEscalationJustification, type LabPlan } from "./test-lab";

const base: LabPlan = { id: "1", status: "rascunho", max_cost_cents: 10000, currency: "BRL", duration_days: 5, created_at: "2026-11-05T10:00:00Z", cooling_started_at: null, started_at: null, ended_at: null, outcome: null, learning: null, spent_cents: null, revenue_cents: null };
const now = new Date("2026-11-07T12:00:00Z");
const caps = { maxTestCostCents: 20000, dailyCapCents: null, weeklyCapCents: null, monthlyCapCents: 30000, currency: "BRL" };

describe("Teto de Risco", () => {
  it("refuses a plan above the per-test ceiling", () => {
    expect(checkAgainstCaps({ maxCostCents: 20001, durationDays: 5, caps, plans: [], now }).ok).toBe(false);
  });
  it("monthly cap R$300 with R$100 already planned refuses R$250, accepts R$200", () => {
    expect(checkAgainstCaps({ maxCostCents: 25000, durationDays: 5, caps: { ...caps, maxTestCostCents: 30000 }, plans: [base], now }).ok).toBe(false);
    expect(checkAgainstCaps({ maxCostCents: 20000, durationDays: 5, caps, plans: [base], now }).ok).toBe(true);
  });
  it("daily cap R$30 refuses R$200 over 5 days (R$40/day)", () => {
    expect(checkAgainstCaps({ maxCostCents: 20000, durationDays: 5, caps: { ...caps, dailyCapCents: 3000 }, plans: [], now }).ok).toBe(false);
  });
});

describe("esfriamento de 10 minutos", () => {
  it("counts down from 10 minutes and stops at zero", () => {
    expect(coolingRemainingMs("2026-11-07T11:55:00Z", now)).toBe(5 * 60 * 1000);
    expect(coolingRemainingMs("2026-11-07T11:00:00Z", now)).toBe(0);
    expect(coolingRemainingMs(null, now)).toBeNull();
  });
});

describe("dobrar para recuperar", () => {
  const lost: LabPlan = { ...base, id: "2", status: "encerrado", ended_at: "2026-11-01T00:00:00Z", spent_cents: 10000, revenue_cents: 0, outcome: "errou", learning: "não vendeu" };
  it("after a loss, a bigger plan needs a reason", () => {
    expect(needsEscalationJustification([lost], 15000, now)).toBe(true);
    expect(needsEscalationJustification([lost], 10000, now)).toBe(false);
  });
  it("no loss, no reason needed", () => {
    expect(needsEscalationJustification([{ ...lost, revenue_cents: 20000 }], 15000, now)).toBe(false);
  });
});

describe("Meu histórico", () => {
  it("hit rate ignores inconclusive tests and shows the sample", () => {
    const closed = (outcome: string): LabPlan => ({ ...base, status: "encerrado", outcome, learning: "aprendi algo" });
    const h = labHistory([closed("acertou"), closed("errou"), closed("inconclusivo")]);
    expect(h.hitRate).toBe(0.5);
    expect(h.sample).toBe(2);
    expect(h.inconclusive).toBe(1);
  });
  it("no decided tests ⇒ no hit rate", () => {
    expect(labHistory([base]).hitRate).toBeNull();
  });
  it("days left for a running test", () => {
    expect(daysLeft({ status: "em_andamento", started_at: "2026-11-05T12:00:00Z", duration_days: 7 }, now)).toBe(5);
  });
});

import { salesTodayByCurrency } from "./test-lab";
describe("Hoje: vendas do dia", () => {
  it("only OBSERVED paid orders from today, per currency; DEMO excluded", () => {
    const now = new Date("2026-11-07T12:00:00Z");
    const r = salesTodayByCurrency([
      { data_kind: "OBSERVED", status: "paid", amount_cents: 2700, currency: "BRL", paid_at: "2026-11-07T01:00:00Z", created_at: "2026-11-07T01:00:00Z" },
      { data_kind: "DEMO", status: "paid", amount_cents: 9999, currency: "BRL", paid_at: "2026-11-07T02:00:00Z", created_at: "2026-11-07T02:00:00Z" },
      { data_kind: "OBSERVED", status: "paid", amount_cents: 5000, currency: "BRL", paid_at: "2026-11-06T23:00:00Z", created_at: "2026-11-06T23:00:00Z" },
      { data_kind: "OBSERVED", status: "pending", amount_cents: 1000, currency: "BRL", paid_at: null, created_at: "2026-11-07T03:00:00Z" },
    ], new Set(["paid"]), now);
    expect(r).toEqual([{ currency: "BRL", cents: 2700, count: 1 }]);
  });
});
