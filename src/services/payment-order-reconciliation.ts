import type { PaymentRecord, PaymentStatus } from "./payment-adapter";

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
 * Unknown payments are rejected instead of creating fabricated orders.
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

  // Avoid unnecessary writes when a verified webhook is replayed with the same state.
  const current = store.getOrderPayment ? await store.getOrderPayment(orderId) : null;
  if (!current || current.status !== nextLink.status || current.providerPaymentId !== nextLink.providerPaymentId || current.amount !== nextLink.amount || current.currency !== nextLink.currency) {
    await store.updateOrderPayment(nextLink);
  }

  return { linked: true, orderId };
}
