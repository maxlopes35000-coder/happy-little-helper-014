import { describe, expect, it } from "vitest";
import { detectFraudSignals, type FraudOrder, type FraudSession } from "./fraud-signals";

const o = (p: Partial<FraudOrder>): FraudOrder => ({ id: Math.random().toString(36), customer_id: "c1", affiliate_id: null, status: "paid", amount_cents: 1000, currency: "BRL", data_kind: "OBSERVED", created_at: "2026-11-01T10:00:00Z", ...p });
const s = (p: Partial<FraudSession>): FraudSession => ({ id: Math.random().toString(36), visitor_id: "v1", status: "failed", created_at: "2026-11-01T10:00:00Z", ...p });
const base = { customerEmails: { c1: "ana@x.com" }, affiliateEmails: {} as Record<string, string | null> };

describe("fraud signals", () => {
  it("3 failed payments from one visitor in 24h", () => {
    const two = detectFraudSignals({ ...base, orders: [], sessions: [s({}), s({ created_at: "2026-11-01T11:00:00Z" })] });
    expect(two).toHaveLength(0);
    const three = detectFraudSignals({ ...base, orders: [], sessions: [s({}), s({ created_at: "2026-11-01T11:00:00Z" }), s({ created_at: "2026-11-01T20:00:00Z" })] });
    expect(three[0]?.rule).toBe("falhas_repetidas");
  });
  it("failures spread over more than 24h do not fire", () => {
    const r = detectFraudSignals({ ...base, orders: [], sessions: [s({ created_at: "2026-11-01T00:00:00Z" }), s({ created_at: "2026-11-02T01:00:00Z" }), s({ created_at: "2026-11-03T02:00:00Z" })] });
    expect(r).toHaveLength(0);
  });
  it("2 refunds for the same customer", () => {
    const r = detectFraudSignals({ ...base, sessions: [], orders: [o({ status: "refunded", created_at: "2026-10-01T00:00:00Z" }), o({ status: "refunded", created_at: "2026-10-20T00:00:00Z" })] });
    expect(r.map((x) => x.rule)).toContain("reembolsos_repetidos");
  });
  it("3 orders in 10 minutes", () => {
    const r = detectFraudSignals({ ...base, sessions: [], orders: [o({ created_at: "2026-11-01T10:00:00Z" }), o({ created_at: "2026-11-01T10:04:00Z" }), o({ created_at: "2026-11-01T10:09:00Z" })] });
    expect(r.map((x) => x.rule)).toContain("rajada_pedidos");
  });
  it("affiliate buying through own link (same e-mail)", () => {
    const r = detectFraudSignals({ customerEmails: { c1: "Ana@X.com" }, affiliateEmails: { a1: "ana@x.com " }, sessions: [], orders: [o({ affiliate_id: "a1" })] });
    expect(r[0]?.rule).toBe("autoindicacao");
    expect(r[0]?.severity).toBe("alta");
  });
  it("ignores DEMO orders", () => {
    const r = detectFraudSignals({ ...base, sessions: [], orders: [o({ status: "refunded", data_kind: "DEMO" }), o({ status: "refunded", data_kind: "DEMO" })] });
    expect(r).toHaveLength(0);
  });
});
