import { describe, expect, it } from "vitest";
import { buildProfitStatement, lastNDays, prorateOperatingCosts, type OperatingCost, type ProfitOrder } from "./ninja-profit";

const order = (over: Partial<ProfitOrder> = {}): ProfitOrder => ({ status: "paid", amountCents: 10_000, feeCents: 500, currency: "BRL", productId: "p1", quantity: 1, dataKind: "OBSERVED", ...over });
const monthly = (over: Partial<OperatingCost> = {}): OperatingCost => ({ id: "c", name: "Ferramenta", amountCents: 3_000, currency: "BRL", recurrence: "mensal", startsOn: "2026-01-01", endsOn: null, ...over });

describe("custos operacionais proporcionais", () => {
  it("a full 30-day month counts the full monthly amount", () => {
    expect(prorateOperatingCosts([monthly()], "2026-11-01", "2026-11-30", "BRL").cents).toBe(3_000);
  });
  it("10 of 30 days count one third", () => {
    expect(prorateOperatingCosts([monthly()], "2026-11-01", "2026-11-10", "BRL").cents).toBe(1_000);
  });
  it("respects start and end dates of the cost", () => {
    expect(prorateOperatingCosts([monthly({ startsOn: "2026-11-21" })], "2026-11-01", "2026-11-30", "BRL").cents).toBe(1_000);
    expect(prorateOperatingCosts([monthly({ endsOn: "2026-10-31" })], "2026-11-01", "2026-11-30", "BRL").cents).toBe(0);
  });
  it("one-off costs count only when their date is inside the period", () => {
    const once = monthly({ recurrence: "unico", amountCents: 5_000, startsOn: "2026-11-15" });
    expect(prorateOperatingCosts([once], "2026-11-01", "2026-11-30", "BRL").cents).toBe(5_000);
    expect(prorateOperatingCosts([once], "2026-12-01", "2026-12-31", "BRL").cents).toBe(0);
  });
  it("never converts currencies: other-currency costs are listed, not summed", () => {
    const r = prorateOperatingCosts([monthly({ currency: "USD", name: "Hospedagem" })], "2026-11-01", "2026-11-30", "BRL");
    expect(r.cents).toBe(0);
    expect(r.otherCurrency).toEqual(["Hospedagem"]);
  });
});

describe("demonstrativo de lucro", () => {
  const base = { productCosts: new Map([["p1", 3_000]]), mediaSpendCents: 2_000, commissions: [{ commissionCents: 800, currency: "BRL", status: "approved" }], operatingCosts: [monthly()], periodStart: "2026-11-01", periodEnd: "2026-11-30" };

  it("revenue minus refunds, fees, product cost, media, commissions and operating costs", () => {
    const s = buildProfitStatement({ ...base, orders: [order(), order({ status: "refunded", amountCents: 4_000 })] });
    // 10000 - 4000 - 500 - 3000 - 2000 - 800 - 3000
    expect(s.netCents).toBe(-3_300);
    expect(s.marginPct).toBeCloseTo(-33, 5);
    expect(s.paidOrders).toBe(1);
  });

  it("excludes demo orders, other-currency orders and reversed commissions", () => {
    const s = buildProfitStatement({ ...base, operatingCosts: [], mediaSpendCents: 0,
      commissions: [{ commissionCents: 800, currency: "BRL", status: "reversed" }],
      orders: [order(), order({ dataKind: "DEMO" }), order({ currency: "USD" })] });
    expect(s.netCents).toBe(10_000 - 500 - 3_000);
    expect(s.warnings.demoOrdersExcluded).toBe(1);
    expect(s.warnings.otherCurrencyOrders).toBe(1);
  });

  it("flags orders whose product cost is unknown or zero instead of hiding them", () => {
    const s = buildProfitStatement({ ...base, productCosts: new Map([["p0", 0]]), orders: [order({ productId: "p0" }), order({ productId: null })] });
    expect(s.warnings.zeroCostOrders).toBe(1);
    expect(s.warnings.unknownProductOrders).toBe(1);
  });

  it("margin is not calculable without revenue", () => {
    expect(buildProfitStatement({ ...base, orders: [] }).marginPct).toBeNull();
  });

  it("last N days is an inclusive range ending today", () => {
    expect(lastNDays(7, new Date("2026-11-10T15:00:00Z"))).toMatchObject({ startDate: "2026-11-04", endDate: "2026-11-10" });
  });
});
