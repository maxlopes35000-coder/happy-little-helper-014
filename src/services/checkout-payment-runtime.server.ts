import { MercadoPagoPaymentAdapter } from "./mercado-pago-payment-adapter.server";
import { StripePaymentAdapter } from "./stripe-payment-adapter.server";
import type { PaymentAdapter, PaymentRecord } from "./payment-adapter";
import { resolvePaymentRoute, type BuyerPaymentContext } from "./ninja-global-payment-router";

type CheckoutPaymentInput = BuyerPaymentContext & {
  amountCents: number;
  description?: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
};

export type CheckoutPaymentResult = {
  route: ReturnType<typeof resolvePaymentRoute>;
  payment: PaymentRecord;
};

function getAdapter(provider: "stripe" | "mercado_pago"): PaymentAdapter {
  return provider === "stripe" ? new StripePaymentAdapter() : new MercadoPagoPaymentAdapter();
}

/**
 * Server-only payment boundary. It resolves the provider, verifies credentials
 * by connecting first, and only then creates a real provider payment.
 * No browser code should import this module and no credentials are returned.
 */
export async function createCheckoutPayment(input: CheckoutPaymentInput): Promise<CheckoutPaymentResult> {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error("invalid_checkout_amount");
  if (!input.idempotencyKey.trim()) throw new Error("checkout_idempotency_required");

  const route = resolvePaymentRoute(input);
  const adapter = getAdapter(route.provider);
  await adapter.authenticate();

  const payment = await adapter.createPayment({
    amount: input.amountCents,
    currency: route.currency,
    description: input.description,
    idempotencyKey: input.idempotencyKey,
    metadata: input.metadata,
  });

  return { route, payment: { ...payment, raw: undefined } };
}
