import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { paymentProviders } from "./payment-provider-registry";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";

/**
 * Registers only providers that have server-side credentials configured.
 * This module must never be imported by browser/client code.
 */
export function bootstrapPaymentProviders() {
  if (typeof window !== "undefined") {
    throw new Error("Payment provider bootstrap is server-only");
  }

  const registered: string[] = [];

  if (process.env["STRIPE_SECRET_KEY"]) {
    if (!paymentProviders.has("stripe")) {
      paymentProviders.register(new StripePaymentAdapter());
    }
    registered.push("stripe");
  }

  if (process.env["MERCADOPAGO_ACCESS_TOKEN"]) {
    if (!paymentProviders.has("mercado_pago")) {
      paymentProviders.register(new MercadoPagoPaymentAdapter());
    }
    registered.push("mercado_pago");
  }

  return registered;
}

export function configuredPaymentProviders() {
  return {
    stripe: Boolean(process.env["STRIPE_SECRET_KEY"]),
    mercado_pago: Boolean(process.env["MERCADOPAGO_ACCESS_TOKEN"]),
  };
}
