import { describe, expect, it } from "vitest";
import { buildFunnel, confidenceFor, simulateOffer, twoProportionZ, validateOfferSim, type FunnelEvent, type FunnelOrder, type FunnelSession } from "./funnel-lab";

let n = 0;
const ev = (p: Partial<FunnelEvent>): FunnelEvent => ({ event_name: "page_view", visitor_id: `v${n++}`, session_id: null, utm_source: null, utm_campaign: null, data_kind: "OBSERVED", created_at: `2026-10-01T00:00:${String(n % 60).padStart(2, "0")}Z`, ...p });
const ord = (p: Partial<FunnelOrder>): FunnelOrder => ({ id: `o${n++}`, status: "paid", amount_cents: 1000, currency: "BRL", utm_source: null, utm_campaign: null, campaign_id: null, data_kind: "OBSERVED", created_at: "2026-10-02T00:00:00Z", ...p });
const ses = (status: string): FunnelSession => ({ id: `s${n++}`, status, visitor_id: null, created_at: "2026-10-02T00:00:00Z" });
const many = <T,>(k: number, f: () => T) => Array.from({ length: k }, f);

describe("confidence", () => {
  it("has no conclusion below 30", () => {
    expect(confidenceFor(29)).toBe("insuficiente");
    expect(confidenceFor(30)).toBe("baixa");
    expect(confidenceFor(100)).toBe("media");
    expect(confidenceFor(400)).toBe("alta");
  });
});

describe("buildFunnel", () => {
  it("excludes DEMO rows and reports how many", () => {
    const r = buildFunnel({ events: [ev({}), ev({ data_kind: "DEMO" })], sessions: [], orders: [ord({ data_kind: "DEMO" })] });
    expect(r.visitors).toBe(1);
    expect(r.paidOrders).toBe(0);
    expect(r.excludedNonObserved).toBe(2);
  });
  it("counts unique visitors, not page views", () => {
    const r = buildFunnel({ events: [ev({ visitor_id: "a" }), ev({ visitor_id: "a" }), ev({ visitor_id: "b" })], sessions: [], orders: [] });
    expect(r.stages[0].count).toBe(2);
  });
  it("skips unmeasured stages instead of reading them as zero", () => {
    const r = buildFunnel({ events: many(100, () => ev({})), sessions: [], orders: many(10, () => ord({})) });
    const leads = r.stages.find((s) => s.id === "leads")!;
    const compra = r.stages.find((s) => s.id === "compra")!;
    expect(leads.measured).toBe(false);
    expect(leads.rate).toBeNull();
    expect(compra.previousCount).toBe(100);
    expect(compra.rate).toBeCloseTo(0.1);
  });
  it("flags a stage bigger than the one before as a tracking gap", () => {
    const r = buildFunnel({ events: many(3, () => ev({})), sessions: [], orders: many(5, () => ord({})) });
    const compra = r.stages.find((s) => s.id === "compra")!;
    expect(compra.inconsistent).toBe(true);
    expect(compra.rate).toBeNull();
    expect(r.detections.some((d) => d.kind === "cobertura")).toBe(true);
  });
  it("sums revenue per currency without converting", () => {
    const r = buildFunnel({ events: [], sessions: [], orders: [ord({ amount_cents: 100 }), ord({ amount_cents: 50, currency: "usd" }), ord({ status: "refunded" })] });
    expect(r.revenue).toEqual({ BRL: 100, USD: 50 });
  });
  it("counts abandonment from checkout sessions", () => {
    const r = buildFunnel({ events: [], sessions: [ses("started"), ses("failed"), ses("paid"), ses("expired")], orders: [] });
    expect(r.abandonment).toMatchObject({ started: 4, stuck: 1, failed: 1, paid: 1, expired: 1 });
  });
  it("names the biggest drop only with 30+ in the previous stage", () => {
    const small = buildFunnel({ events: many(20, () => ev({})), sessions: [], orders: many(1, () => ord({})) });
    expect(small.detections.some((d) => d.kind === "perda")).toBe(false);
    const big = buildFunnel({ events: many(200, () => ev({})), sessions: [...many(30, () => ses("paid")), ...many(5, () => ses("failed")), ...many(5, () => ses("started"))], orders: many(30, () => ord({})) });
    const perda = big.detections.find((d) => d.kind === "perda")!;
    expect(perda.id).toBe("perda-visitas-checkout");
  });
  it("attributes visits by first UTM and orders by the order's UTM", () => {
    const r = buildFunnel({
      events: [ev({ visitor_id: "a", utm_source: "Meta", created_at: "2026-10-01T00:00:00Z" }), ev({ visitor_id: "a", utm_source: "google", created_at: "2026-10-01T01:00:00Z" })],
      sessions: [], orders: [ord({ utm_source: "google" })],
    });
    expect(r.channels.find((c) => c.key === "meta")?.visitors).toBe(1);
    expect(r.channels.find((c) => c.key === "google")?.paidOrders).toBe(1);
  });
  it("flags a channel only when the difference is significant", () => {
    const events = [...many(200, () => ev({ utm_source: "meta" })), ...many(200, () => ev({ utm_source: "google" }))];
    const orders = [...many(2, () => ord({ utm_source: "meta" })), ...many(30, () => ord({ utm_source: "google" }))];
    const r = buildFunnel({ events, sessions: [], orders });
    expect(r.detections.find((d) => d.id === "canal-meta")?.kind).toBe("canal_fraco");
    expect(r.detections.find((d) => d.id === "canal-google")?.kind).toBe("canal_forte");
  });
});

describe("twoProportionZ", () => {
  it("returns null under the minimum sample", () => {
    expect(twoProportionZ(1, 10, 5, 100)).toBeNull();
  });
});

describe("simulateOffer", () => {
  const base = { visitors: 1000, conversionRate: 0.02, conversionOrigin: "OBSERVADO" as const, priceCents: 10000, unitCostCents: 4000, newPriceCents: 12000, conversionChangePct: -10 };
  it("computes current and simulated outcomes from the stated inputs", () => {
    const r = simulateOffer(base);
    expect(r.current.orders).toBeCloseTo(20);
    expect(r.current.profitCents).toBeCloseTo(120000);
    expect(r.simulated.conversionRate).toBeCloseTo(0.018);
    expect(r.simulated.revenueCents).toBeCloseTo(216000);
    expect(r.simulated.profitCents).toBeCloseTo(144000);
    expect(r.breakEvenRate).toBeCloseTo(0.015);
  });
  it("compares revenue only when the product has no cost", () => {
    const r = simulateOffer({ ...base, unitCostCents: null });
    expect(r.current.profitCents).toBeNull();
    expect(r.breakEvenBasis).toBe("receita");
    expect(r.excluded.length).toBe(1);
  });
  it("rejects impossible inputs", () => {
    expect(validateOfferSim({ ...base, conversionRate: 0 })).toBeTruthy();
    expect(validateOfferSim({ ...base, newPriceCents: 0 })).toBeTruthy();
    expect(validateOfferSim(base)).toBeNull();
  });
});
