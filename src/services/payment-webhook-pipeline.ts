import type { PaymentRecord } from "./payment-adapter";
import {
  PaymentWebhookRouter,
  type PaymentWebhookEventStore,
} from "./payment-webhook-router";
import {
  reconcilePaymentToOrder,
  type PaymentOrderStore,
} from "./payment-order-reconciliation";

export type PaymentWebhookPipelineResult = {
  payment: PaymentRecord | null;
  reconciled: boolean;
  orderId?: string;
};

/**
 * End-to-end orchestration boundary: idempotent webhook -> verified payment
 * -> matching order reconciliation. Unknown events never fabricate orders.
 */
export async function processPaymentWebhook(
  router: PaymentWebhookRouter,
  provider: string,
  eventId: string,
  payload: unknown,
  signature: string | undefined,
  orderStore: PaymentOrderStore,
): Promise<PaymentWebhookPipelineResult> {
  const payment = await router.handle(provider, eventId, payload, signature);
  if (!payment) return { payment: null, reconciled: false };

  const reconciliation = await reconcilePaymentToOrder(orderStore, payment);
  // A verified payment without a matching order is intentionally surfaced as
  // unreconciled; callers must never treat that state as a completed sale.
  if (!reconciliation.linked) {
    return { payment, reconciled: false };
  }
  return {
    payment,
    reconciled: reconciliation.linked,
    orderId: reconciliation.orderId,
  };
}

export type PaymentWebhookDependencies = {
  eventStore: PaymentWebhookEventStore;
  orderStore: PaymentOrderStore;
};
