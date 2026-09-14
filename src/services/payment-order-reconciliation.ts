import type { PaymentRecord, PaymentStatus } from "./payment-adapter";
import { assertPaymentTransition } from "./payment-state-machine";

export type PaymentOrderLink = {
  orderId: string;
  provider: string;
  providerPaymentId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
};

export type PaymentOrderStore = {
  findOrderIdByPayment(provider: string, providerPaymentId: string): Promise<string | null>;
  updateOrderPayment(link: PaymentOrderLink): Promise<void>;
  getOrderPayment?(orderId: string): Promise<PaymentOrderLink | null>;
};

/**
 * Applies verified provider payment state to the matching order.
 * Unknown payments and illegal state regressions are rejected.
 */
export async function reconcilePaymentToOrder(
  store: PaymentOrderStore,
  payment: PaymentRecord,
): Promise<{ linked: boolean; orderId?: string }> {
  const orderId = await store.findOrderIdByPayment(payment.provider, payment.providerPaymentId);
  if (!orderId) return { linked: false };

  const nextLink: PaymentOrderLink = {
    orderId,
    provider: payment.provider,
    providerPaymentId: payment.providerPaymentId,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
  };

  // Provider webhooks can arrive more than once and can be delayed/out of order.
  const current = store.getOrderPayment ? await store.getOrderPayment(orderId) : null;
  if (current) {
    assertPaymentTransition(current.status, nextLink.status);
  }

  if (
    !current ||
    current.status !== nextLink.status ||
    current.providerPaymentId !== nextLink.providerPaymentId ||
    current.amount !== nextLink.amount ||
    current.currency !== nextLink.currency
  ) {
    await store.updateOrderPayment(nextLink);
  }

  return { linked: true, orderId };
}
