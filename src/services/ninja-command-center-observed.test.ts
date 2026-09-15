import { describe, expect, it } from "vitest";
import {
  aggregateObservedCommandMetrics,
  formatObservedCurrency,
} from "./ninja-command-center-observed";

describe("aggregateObservedCommandMetrics", () => {
  it("uses paid orders as the revenue and purchase source", () => {
    const result = aggregateObservedCommandMetrics(
      [
        { status: "paid", amountCents: 10000, feeCents: 500, currency: "BRL", productCostCents: 1500, createdAt: "2026-09-14T10:00:00Z" },
        { status: "pending", amountCents: 90000, feeCents: 0, currency: "BRL", productCostCents: 0, createdAt: "2026-09-14T10:01:00Z" },
      ],
      [{ spendCents: 2000, impressions: 1000, clicks: 100, conversions: 99, observedAt: "2026-09-14T10:02:00Z" }],
    );

    expect(result.revenueCents).toBe(10000);
    expect(result.conversions).toBe(1);
    expect(result.spendCents).toBe(2000);
    expect(result.profitCents).toBe(6000);
    expect(result.roas).toBe(5);
    expect(result.margin).toBe(0.6);
  });

  it("does not create fake metrics when there is no observed data", () => {
    const result = aggregateObservedCommandMetrics([], []);
    expect(result.revenueCents).toBe(0);
    expect(result.spendCents).toBe(0);
    expect(result.conversions).toBe(0);
    expect(result.roas).toBeNull();
    expect(result.margin).toBeNull();
    expect(result.observedAt).toBeNull();
  });

  it("falls back to provider conversions only when no paid order exists", () => {
    const result = aggregateObservedCommandMetrics([], [
      { spendCents: 5000, impressions: 200, clicks: 20, conversions: 4, observedAt: "2026-09-14T12:00:00Z" },
    ]);
    expect(result.conversions).toBe(4);
    expect(result.revenueCents).toBe(0);
    expect(result.roas).toBe(0);
  });

  it("formats observed currency consistently", () => {
    expect(formatObservedCurrency(12345)).toContain("123,45");
  });
});
