import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter";
import { createMercadoPagoHttpClient, createStripeHttpClient } from "./payment-http-clients.server";
import { paymentProviders } from "./payment-provider-registry";
import { StripePaymentAdapter } from "./stripe-payment-adapter";

/**
 * Server-only provider bootstrap. Credentials are read at runtime and never
 * exposed to browser bundles. Missing credentials simply leave a provider
 * unconfigured until the operator completes setup.
 */
export function getPaymentServerRegistry() {
  if (process.env["STRIPE_SECRET_KEY"] && !paymentProviders.has("stripe")) {
    paymentProviders.register(new StripePaymentAdapter(createStripeHttpClient()));
  }
  if (process.env["MERCADOPAGO_ACCESS_TOKEN"] && !paymentProviders.has("mercado_pago")) {
    paymentProviders.register(new MercadoPagoPaymentAdapter(createMercadoPagoHttpClient()));
  }
  return paymentProviders;
}

