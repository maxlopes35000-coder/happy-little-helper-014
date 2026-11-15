import { describe, expect, it } from "vitest";
import { buildGuardRows, evaluateGuard, parseMoneyToCents, summarizeGuards, validateGuardInput, type GuardCampaign, type GuardRule } from "./budget-guard";

const camp = (o: Partial<GuardCampaign> = {}): GuardCampaign => ({ id: "c1", name: "A", channel: "google", status: "active", spend_cents: 0, daily_budget_cents: 5000, data_kind: "OBSERVED", ...o });
const rule = (o: Partial<GuardRule> = {}): GuardRule => ({ campaign_id: "c1", max_daily_budget_cents: 5000, max_total_spend_cents: 100000, auto_pause_on_limit: true, updated_at: "2026-11-15T00:00:00Z", ...o });

describe("budget guard", () => {
  it("campaign without saved cap is sem_teto", () => {
    expect(evaluateGuard(camp(), null).state).toBe("sem_teto");
  });
  it("total spend equal to the total cap is atingido", () => {
    expect(evaluateGuard(camp({ spend_cents: 100000 }), rule()).state).toBe("atingido");
  });
  it("daily budget above the daily cap is orcamento_acima", () => {
    expect(evaluateGuard(camp({ daily_budget_cents: 6000 }), rule()).state).toBe("orcamento_acima");
  });
  it("80% of the total cap is perto; 79% is dentro", () => {
    expect(evaluateGuard(camp({ spend_cents: 80000 }), rule()).state).toBe("perto");
    expect(evaluateGuard(camp({ spend_cents: 79000 }), rule()).state).toBe("dentro");
  });
  it("DEMO campaigns never count in the summary", () => {
    const rows = buildGuardRows([camp({ id: "d", data_kind: "DEMO" }), camp({ id: "o" })], []);
    const s = summarizeGuards(rows);
    expect(s).toMatchObject({ total: 1, demo: 1, sem_teto: 1 });
  });
  it("needs at least one cap and total >= daily", () => {
    expect(validateGuardInput({ maxDailyBudgetCents: null, maxTotalSpendCents: null })).not.toBeNull();
    expect(validateGuardInput({ maxDailyBudgetCents: 0, maxTotalSpendCents: null })).not.toBeNull();
    expect(validateGuardInput({ maxDailyBudgetCents: 5000, maxTotalSpendCents: 4000 })).not.toBeNull();
    expect(validateGuardInput({ maxDailyBudgetCents: 5000, maxTotalSpendCents: null })).toBeNull();
  });
  it("parses Brazilian money text", () => {
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
    expect(parseMoneyToCents("50")).toBe(5000);
    expect(parseMoneyToCents("")).toBeNull();
    expect(Number.isNaN(parseMoneyToCents("abc"))).toBe(true);
  });
});
