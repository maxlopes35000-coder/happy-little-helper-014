import { describe, expect, it } from "vitest";
import { resolvePaymentRoute } from "./ninja-global-payment-router";

describe("NINJA PAY global routing integrity", () => {
  it("keeps Brazil explicitly on the Brazilian payment route", () => {
    const route = resolvePaymentRoute({ countryCode: "BR", currency: "BRL", preferredMethod: "pix" });
    expect(route.provider).toBe("mercado_pago");
    expect(route.currency).toBe("BRL");
    expect(route.methods).toContain("pix");
  });

  it("keeps international USD buyers on Stripe", () => {
    const route = resolvePaymentRoute({ countryCode: "US", currency: "USD", preferredMethod: "card" });
    expect(route.provider).toBe("stripe");
    expect(route.currency).toBe("USD");
    expect(route.methods).toContain("card");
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
