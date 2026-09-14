import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { paymentProviders } from "./payment-provider-registry";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";

export function registerConfiguredPaymentProviders() {
  if (process.env["STRIPE_SECRET_KEY"] && !paymentProviders.has("stripe")) paymentProviders.register(new StripePaymentAdapter());
  if (process.env["MERCADOPAGO_ACCESS_TOKEN"] && !paymentProviders.has("mercado_pago")) paymentProviders.register(new MercadoPagoPaymentAdapter());
  return paymentProviders.list();
}
