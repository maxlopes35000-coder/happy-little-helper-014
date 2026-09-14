import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { paymentProviders } from "./payment-provider-registry";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";

/**
 * Server-only provider bootstrap.
 * Missing credentials intentionally leave the provider unregistered so the
 * application can run without pretending that a live integration exists.
 */
export function registerConfiguredPaymentProviders() {
  if (process.env.STRIPE_SECRET_KEY && !paymentProviders.has("stripe")) {
    paymentProviders.register(new StripePaymentAdapter());
  }

  if (process.env.MERCADOPAGO_ACCESS_TOKEN && !paymentProviders.has("mercado_pago")) {
    paymentProviders.register(new MercadoPagoPaymentAdapter());
  }

  return paymentProviders.list();
}
