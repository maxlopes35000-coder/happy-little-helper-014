import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

type StripeLikeClient = {
  createPaymentIntent(request: PaymentRequest): Promise<PaymentRecord>;
  refund(request: RefundRequest): Promise<PaymentRecord>;
  getPayment(id: string): Promise<PaymentRecord | null>;
  verifyWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null>;
};

/**
 * Stripe adapter boundary. The client implementation is injected so secrets
 * never live in UI code and sandbox/live clients can be swapped safely.
 */
export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider = "stripe";

  constructor(private readonly client: StripeLikeClient) {}

  async connect() {}
  async authenticate() {}

  createPayment(request: PaymentRequest) {
    return this.client.createPaymentIntent(request);
  }

  refundPayment(request: RefundRequest) {
    return this.client.refund(request);
  }

  getPayment(providerPaymentId: string) {
    return this.client.getPayment(providerPaymentId);
  }

  async getStatus(providerPaymentId: string): Promise<PaymentStatus> {
    const payment = await this.getPayment(providerPaymentId);
    if (!payment) throw new Error("Stripe payment not found");
    return payment.status;
  }

  handleWebhook(payload: unknown, signature?: string) {
    return this.client.verifyWebhook(payload, signature);
  }
}
