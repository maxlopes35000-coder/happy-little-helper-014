import { describe, expect, it } from "vitest";
import type { PaymentRecord } from "./payment-adapter";
import { reconcilePaymentToOrder, type PaymentOrderLink, type PaymentOrderStore } from "./payment-order-reconciliation";

const payment: PaymentRecord = {
  provider: "stripe",
  providerPaymentId: "pi_test_123",
  status: "paid",
  amount: 1990,
  currency: "USD",
};

function makeStore(current: PaymentOrderLink | null, paymentId = payment.providerPaymentId) {
  const updates: PaymentOrderLink[] = [];
  const store: PaymentOrderStore = {
    async findOrderIdByPayment(provider, providerPaymentId) {
      return provider === "stripe" && providerPaymentId === paymentId ? "order_123" : null;
    },
    async getOrderPayment() {
      return current;
    },
    async updateOrderPayment(link) {
      updates.push(link);
    },
  };
  return { store, updates };
}

describe("Commerce payment → order reconciliation", () => {
  it("does not link an unknown provider payment", async () => {
    const { store, updates } = makeStore(null, "different_payment");
    await expect(reconcilePaymentToOrder(store, payment)).resolves.toEqual({ linked: false });
    expect(updates).toHaveLength(0);
  });

  it("moves a pending order to paid", async () => {
    const current: PaymentOrderLink = {
      orderId: "order_123",
      provider: "stripe",
      providerPaymentId: "pi_test_123",
      status: "pending",
      amount: 1990,
      currency: "USD",
    };
    const { store, updates } = makeStore(current);
    await expect(reconcilePaymentToOrder(store, payment)).resolves.toEqual({ linked: true, orderId: "order_123" });
    expect(updates).toEqual([{ ...current, status: "paid" }]);
  });

  it("makes an identical webhook replay a no-op", async () => {
    const current: PaymentOrderLink = {
      orderId: "order_123",
      provider: "stripe",
      providerPaymentId: "pi_test_123",
      status: "paid",
      amount: 1990,
      currency: "USD",
    };
    const { store, updates } = makeStore(current);
    await reconcilePaymentToOrder(store, payment);
    expect(updates).toHaveLength(0);
  });

  it("rejects a stale paid → pending regression", async () => {
    const current: PaymentOrderLink = {
      orderId: "order_123",
      provider: "stripe",
      providerPaymentId: "pi_test_123",
      status: "paid",
      amount: 1990,
      currency: "USD",
    };
    const { store, updates } = makeStore(current);
    await expect(reconcilePaymentToOrder(store, { ...payment, status: "pending" })).rejects.toThrow("Invalid payment transition: paid -> pending");
    expect(updates).toHaveLength(0);
  });

  it("allows the canonical paid → refunded transition", async () => {
    const current: PaymentOrderLink = {
      orderId: "order_123",
      provider: "stripe",
      providerPaymentId: "pi_test_123",
      status: "paid",
      amount: 1990,
      currency: "USD",
    };
    const { store, updates } = makeStore(current);
    await reconcilePaymentToOrder(store, { ...payment, status: "refunded" });
    expect(updates).toEqual([{ ...current, status: "refunded" }]);
  });
});
