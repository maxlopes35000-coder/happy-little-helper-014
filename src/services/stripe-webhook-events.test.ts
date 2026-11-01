import { describe, expect, it } from "vitest";
import { paymentMatchesOrder, readStripeEvent, redactStripeEvent } from "./stripe-webhook-events";

const ORDER = "11111111-1111-4111-8111-111111111111";
const PROJECT = "22222222-2222-4222-8222-222222222222";
const session = (over: Record<string, unknown> = {}) => ({
  id: "evt_1", type: "checkout.session.completed",
  data: { object: { id: "cs_1", payment_status: "paid", amount_total: 9700, currency: "brl", payment_intent: "pi_1", metadata: { order_id: ORDER, project_id: PROJECT }, customer_details: { email: "a@b.com" }, ...over } },
});

describe("stripe webhook reader", () => {
  it("confirms a paid checkout with the order reference", () => {
    expect(readStripeEvent(session())).toEqual({ kind: "paid", orderId: ORDER, projectId: PROJECT, amountCents: 9700, currency: "BRL", paymentIntentId: "pi_1", checkoutSessionId: "cs_1" });
  });
  it("does not confirm a checkout that is not paid yet (e.g. boleto pending)", () => {
    expect(readStripeEvent(session({ payment_status: "unpaid" })).kind).toBe("ignore");
  });
  it("ignores a paid checkout without a valid order reference", () => {
    expect(readStripeEvent(session({ metadata: { order_id: "x", project_id: PROJECT } })).kind).toBe("ignore");
  });
  it("reads full and partial refunds", () => {
    const full = readStripeEvent({ type: "charge.refunded", data: { object: { payment_intent: "pi_1", amount: 9700, amount_refunded: 9700, refunded: true } } });
    const part = readStripeEvent({ type: "charge.refunded", data: { object: { payment_intent: "pi_1", amount: 9700, amount_refunded: 1000, refunded: false } } });
    expect(full).toMatchObject({ kind: "refunded", fullRefund: true });
    expect(part).toMatchObject({ kind: "refunded", fullRefund: false, refundedCents: 1000 });
  });
});

describe("payment vs order", () => {
  it("requires the exact amount and currency", () => {
    expect(paymentMatchesOrder({ amountCents: 9700, currency: "BRL" }, { amount_cents: 9700, currency: "brl" })).toBe(true);
    expect(paymentMatchesOrder({ amountCents: 9600, currency: "BRL" }, { amount_cents: 9700, currency: "BRL" })).toBe(false);
    expect(paymentMatchesOrder({ amountCents: 9700, currency: "USD" }, { amount_cents: 9700, currency: "BRL" })).toBe(false);
  });
  it("stores no buyer email in the saved summary", () => {
    expect(JSON.stringify(redactStripeEvent(session()))).not.toContain("a@b.com");
  });
});
