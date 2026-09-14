import type { PaymentStatus } from "./payment-adapter";

const allowed: Record<PaymentStatus, readonly PaymentStatus[]> = {
  pending: ["processing", "paid", "failed", "cancelled"],
  processing: ["paid", "failed", "cancelled"],
  paid: ["refunded"],
  failed: [],
  refunded: [],
  cancelled: [],
};

/** Prevents stale/replayed provider events from moving a payment backwards. */
export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus) {
  return from === to || allowed[from].includes(to);
}

export function assertPaymentTransition(from: PaymentStatus, to: PaymentStatus) {
  if (!canTransitionPayment(from, to)) {
    throw new Error(`Invalid payment transition: ${from} -> ${to}`);
  }
  return to;
}
