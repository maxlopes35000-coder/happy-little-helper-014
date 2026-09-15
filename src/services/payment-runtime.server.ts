import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { PaymentWebhookRouter } from "./payment-webhook-router";
import { paymentProviders } from "./payment-provider-registry";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";

/**
 * Server-only payment runtime.
 * Credentials are read from process.env and providers are registered only when
 * their required credentials are present. Nothing from this module should be
 * imported by browser/client code.
 */
let initialized = false;

export function initializePaymentRuntime() {
  if (initialized) return paymentProviders;

  if (process.env["STRIPE_SECRET_KEY"] && process.env["STRIPE_WEBHOOK_SECRET"] && !paymentProviders.has("stripe")) {
    paymentProviders.register(new StripePaymentAdapter());
  }

  if (process.env["MERCADOPAGO_ACCESS_TOKEN"] && process.env["MERCADOPAGO_WEBHOOK_SECRET"] && !paymentProviders.has("mercado_pago")) {
    paymentProviders.register(new MercadoPagoPaymentAdapter());
  }

  initialized = true;
  return paymentProviders;
}

export async function paymentProviderReadiness() {
  initializePaymentRuntime();
  const providers = paymentProviders.list();
  return Promise.all(providers.map((provider) => paymentProviders.readiness(provider)));
}

export function createPaymentWebhookRouter() {
  initializePaymentRuntime();
  const router = new PaymentWebhookRouter();

  if (paymentProviders.has("stripe")) {
    router.register("stripe", (payload, signature) =>
      paymentProviders.get("stripe").handleWebhook(payload, signature),
    );
  }

  if (paymentProviders.has("mercado_pago")) {
    router.register("mercado_pago", (payload, signature) =>
      paymentProviders.get("mercado_pago").handleWebhook(payload, signature),
    );
  }

  return router;
}
