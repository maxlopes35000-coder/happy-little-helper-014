import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";
import { paymentProviders } from "./payment-provider-registry";

/**
 * Registers only providers whose server credentials are present.
 * This module must never be imported by browser/client bundles.
 */
export function configurePaymentProviders() {
  const configured: string[] = [];

  if (process.env.STRIPE_SECRET_KEY) {
    if (!paymentProviders.has("stripe")) {
      paymentProviders.register(new StripePaymentAdapter());
    }
    configured.push("stripe");
  }

  if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
    if (!paymentProviders.has("mercado_pago")) {
      paymentProviders.register(new MercadoPagoPaymentAdapter());
    }
    configured.push("mercado_pago");
  }

  return configured;
}

export { paymentProviders };
