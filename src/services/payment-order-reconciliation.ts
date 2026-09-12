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

  await store.updateOrderPayment({
    orderId,
    provider: payment.provider,
    providerPaymentId: payment.providerPaymentId,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
  });

  return { linked: true, orderId };
}
