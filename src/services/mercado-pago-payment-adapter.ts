import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

type MercadoPagoLikeClient = {
  createPayment(request: PaymentRequest): Promise<PaymentRecord>;
  refund(request: RefundRequest): Promise<PaymentRecord>;
  getPayment(id: string): Promise<PaymentRecord | null>;
  verifyWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null>;
};

/**
 * Mercado Pago adapter boundary. Provider credentials stay inside the
 * injected server-side client; this adapter is not a claim of live connection.
 */
export class MercadoPagoPaymentAdapter implements PaymentAdapter {
  readonly provider = "mercado_pago";

  constructor(private readonly client: MercadoPagoLikeClient) {}

  async connect() {}
  async authenticate() {}

  createPayment(request: PaymentRequest) {
    return this.client.createPayment(request);
  }

  refundPayment(request: RefundRequest) {
    return this.client.refund(request);
  }

  getPayment(providerPaymentId: string) {
    return this.client.getPayment(providerPaymentId);
  }

  async getStatus(providerPaymentId: string): Promise<PaymentStatus> {
    const payment = await this.getPayment(providerPaymentId);
    if (!payment) throw new Error("Mercado Pago payment not found");
    return payment.status;
  }

  handleWebhook(payload: unknown, signature?: string) {
    return this.client.verifyWebhook(payload, signature);
  }
}
