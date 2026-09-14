import type { PaymentRecord } from "./payment-adapter";
import type { PaymentOrderStore } from "./payment-order-reconciliation";
import { reconcilePaymentToOrder } from "./payment-order-reconciliation";
import { PaymentWebhookRouter, type PaymentWebhookEventStore } from "./payment-webhook-router";

export type PaymentWebhookRequest = {
  provider: string;
  eventId: string;
  payload: unknown;
  signature?: string;
};

export type PaymentWebhookResult = {
  payment: PaymentRecord | null;
  linked: boolean;
  orderId?: string;
};

/**
 * Server-only orchestration boundary: provider signature verification happens
 * inside the adapter, then a verified payment is reconciled through the
 * payment state machine into the order store.
 */
export class PaymentWebhookProcessor {
  constructor(
    private readonly router: PaymentWebhookRouter,
    private readonly orders: PaymentOrderStore,
  ) {}

  static create(eventStore?: PaymentWebhookEventStore, orders?: PaymentOrderStore) {
    if (!orders) throw new Error("PaymentWebhookProcessor requires an order store");
    return new PaymentWebhookProcessor(new PaymentWebhookRouter(eventStore), orders);
  }

  registerProvider(provider: string, handler: (payload: unknown, signature?: string) => Promise<PaymentRecord | null>) {
    this.router.register(provider, handler);
  }

  async process(request: PaymentWebhookRequest): Promise<PaymentWebhookResult> {
    const payment = await this.router.handle(
      request.provider,
      request.eventId,
      request.payload,
      request.signature,
    );

    if (!payment) return { payment: null, linked: false };

    const reconciliation = await reconcilePaymentToOrder(this.orders, payment);
    return { payment, ...reconciliation };
  }
}
