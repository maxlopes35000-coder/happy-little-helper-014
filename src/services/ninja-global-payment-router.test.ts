import { describe, expect, it } from "vitest";
import {
  isSupportedBuyerCountry,
  isSupportedPaymentCurrency,
  normalizeCountry,
  normalizeCurrency,
  resolvePaymentRoute,
} from "./ninja-global-payment-router";

describe("NINJA PAY GLOBAL routing", () => {
  it("routes Brazil to Mercado Pago with Brazilian methods", () => {
    expect(resolvePaymentRoute({ countryCode: "br" })).toEqual({ provider: "mercado_pago", methods: ["pix", "boleto", "card"], currency: "BRL", reason: "buyer_country" });
  });

  it("uses BRL as a safe country-missing Brazil signal", () => {
    expect(resolvePaymentRoute({ currency: "BRL" }).provider).toBe("mercado_pago");
  });

  it("routes non-Brazil buyers to Stripe", () => {
    expect(resolvePaymentRoute({ countryCode: "US", currency: "USD" })).toEqual({ provider: "stripe", methods: ["card", "local"], currency: "USD", reason: "buyer_country" });
  });

  it("never invents a country when location data is absent", () => {
    expect(resolvePaymentRoute({})).toEqual({ provider: "stripe", methods: ["card", "local"], currency: "USD", reason: "fallback" });
  });

  it("normalizes and rejects malformed commercial inputs", () => {
    expect(normalizeCountry(" br ")).toBe("BR");
    expect(normalizeCountry("BRA")).toBeNull();
    expect(normalizeCurrency(" eur ")).toBe("EUR");
    expect(normalizeCurrency("XYZ")).toBeNull();
    expect(isSupportedBuyerCountry("US")).toBe(true);
    expect(isSupportedBuyerCountry("USA")).toBe(false);
    expect(isSupportedPaymentCurrency("MXN")).toBe(true);
    expect(isSupportedPaymentCurrency("ABC")).toBe(false);
  });
});
