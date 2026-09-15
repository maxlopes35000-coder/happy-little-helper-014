import { describe, expect, it } from "vitest";
import { resolvePaymentRoute } from "./ninja-global-payment-router";

describe("NINJA PAY global routing integrity", () => {
  it("keeps Brazil explicitly on the Brazilian payment route", () => {
    const route = resolvePaymentRoute({ countryCode: "BR", currency: "BRL", preferredMethod: "pix" });
    expect(route.provider).toBe("mercado_pago");
    expect(route.currency).toBe("BRL");
    expect(route.methods).toContain("pix");
    expect(route.reason).toBe("buyer_country");
  });

  it("keeps international USD buyers on Stripe", () => {
    const route = resolvePaymentRoute({ countryCode: "US", currency: "USD", preferredMethod: "card" });
    expect(route.provider).toBe("stripe");
    expect(route.currency).toBe("USD");
    expect(route.methods).toContain("card");
    expect(route.reason).toBe("buyer_country");
  });

  it("preserves each supported international currency on the Stripe route", () => {
    for (const currency of ["USD", "EUR", "GBP", "CAD", "MXN"] as const) {
      const route = resolvePaymentRoute({ countryCode: "US", currency });
      expect(route.provider).toBe("stripe");
      expect(route.currency).toBe(currency);
      expect(route.methods).toContain("card");
    }
  });

  it("normalizes case and surrounding whitespace before routing", () => {
    const brazil = resolvePaymentRoute({ countryCode: " br ", currency: " brl " });
    expect(brazil.provider).toBe("mercado_pago");
    expect(brazil.currency).toBe("BRL");

    const international = resolvePaymentRoute({ countryCode: " us ", currency: " usd " });
    expect(international.provider).toBe("stripe");
    expect(international.currency).toBe("USD");
  });

  it("never trusts malformed country or currency input", () => {
    const route = resolvePaymentRoute({ countryCode: "USA", currency: "ABC" });
    expect(route.provider).toBe("stripe");
    expect(route.currency).toBe("USD");
    expect(route.reason).toBe("fallback");
  });

  it("does not invent Brazil from an absent country unless BRL is explicit", () => {
    expect(resolvePaymentRoute({}).provider).toBe("stripe");
    expect(resolvePaymentRoute({ currency: "BRL" }).provider).toBe("mercado_pago");
  });
});
