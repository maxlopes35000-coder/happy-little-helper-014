import type { PaymentRecord } from "./payment-adapter";
import { PaymentWebhookRouter, type PaymentWebhookEventStore } from "./payment-webhook-router";
import { reconcilePaymentToOrder, type PaymentOrderStore } from "./payment-order-reconciliation";
export type PaymentWebhookPipelineResult = { payment: PaymentRecord | null; reconciled: boolean; orderId?: string };
export async function processPaymentWebhook(router: PaymentWebhookRouter, provider: string, eventId: string, payload: unknown, signature: string | undefined, orderStore: PaymentOrderStore): Promise<PaymentWebhookPipelineResult> {
  const payment = await router.handle(provider, eventId, payload, signature);
  if (!payment) return { payment: null, reconciled: false };
  const reconciliation = await reconcilePaymentToOrder(orderStore, payment);
  if (!reconciliation.linked) return { payment, reconciled: false };
  return { payment, reconciled: true, ...(reconciliation.orderId ? { orderId: reconciliation.orderId } : {}) };
}
export type PaymentWebhookDependencies = { eventStore: PaymentWebhookEventStore; orderStore: PaymentOrderStore };
