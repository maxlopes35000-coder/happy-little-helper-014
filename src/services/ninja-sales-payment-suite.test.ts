import { describe, expect, it } from "vitest";
import {
  calculateAffiliateCommission,
  isCartRecoverable,
  resolveSalesCheckoutRoute,
  validatePostCheckoutStep,
  validateSalesCheckout,
} from "./ninja-sales-payment-suite";

describe("ninja sales/payment suite", () => {
  it("routes persisted BRL to Mercado Pago with PIX, boleto and card", () => {
    expect(resolveSalesCheckoutRoute({ countryCode: "br", currency: "BRL" })).toMatchObject({
      provider: "mercado_pago",
      currency: "BRL",
      methods: ["pix", "boleto", "card"],
    });
  });

  it("routes international buyers to Stripe", () => {
    expect(resolveSalesCheckoutRoute({ countryCode: "US", currency: "USD" })).toMatchObject({
      provider: "stripe",
      currency: "USD",
      methods: ["card"],
      recurringSupported: true,
    });
  });

  it("rejects an unavailable payment method", () => {
    expect(validateSalesCheckout({ countryCode: "US", currency: "USD", paymentMethod: "pix" })).toContain("payment_method_unavailable_for_route");
  });

  it("rejects recurring billing on a route that does not support it", () => {
    expect(validateSalesCheckout({ countryCode: "BR", currency: "BRL", paymentMethod: "pix", billingInterval: "month" })).toContain("recurring_not_supported_by_route");
  });

  it("calculates capped affiliate commissions", () => {
    expect(calculateAffiliateCommission(10000, "percentage", 20)).toBe(2000);
    expect(calculateAffiliateCommission(10000, "fixed", 12000)).toBe(10000);
  });

  it("only recovers open, non-expired carts", () => {
    expect(isCartRecoverable("open", Date.parse("2026-09-27T12:00:00Z"), "2026-09-27T13:00:00Z")).toBe(true);
    expect(isCartRecoverable("open", Date.parse("2026-09-27T14:00:00Z"), "2026-09-27T13:00:00Z")).toBe(false);
    expect(isCartRecoverable("recovered", Date.parse("2026-09-27T12:00:00Z"), "2026-09-27T13:00:00Z")).toBe(false);
  });

  it("validates post-checkout offer steps", () => {
    expect(validatePostCheckoutStep("upsell", 1, "offer-a", "offer-b")).toEqual([]);
    expect(validatePostCheckoutStep("upsell", 0, "offer-a", "offer-a")).toContain("invalid_target_offer");
  });
});


it("fails closed when currency is missing", () => {
  expect(() => resolveSalesCheckoutRoute({ countryCode: "BR" })).toThrow("currency_required");
});
