import type { PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";

/**
 * Deterministic local payment adapter used to exercise NINJA Pay flows
 * without pretending that an external provider is connected.
 */
export class SandboxPaymentAdapter {
  readonly provider = "sandbox";
  private readonly payments = new Map<string, PaymentRecord>();

  async connect() {}

  async authenticate() {}

  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const existing = [...this.payments.values()].find(
      (payment) => payment.raw && typeof payment.raw === "object" && (payment.raw as { idempotencyKey?: string }).idempotencyKey === request.idempotencyKey,
    );
    if (existing) return existing;

    const record: PaymentRecord = {
      provider: this.provider,
      providerPaymentId: `sandbox_${request.idempotencyKey}`,
      status: "pending",
      amount: request.amount,
      currency: request.currency,
      raw: { idempotencyKey: request.idempotencyKey, metadata: request.metadata ?? {} },
    };
    this.payments.set(record.providerPaymentId, record);
    return record;
  }

  async refundPayment(request: RefundRequest): Promise<PaymentRecord> {
    const current = this.payments.get(request.providerPaymentId);
    if (!current) throw new Error(`Sandbox payment not found: ${request.providerPaymentId}`);
    const refunded: PaymentRecord = { ...current, status: "refunded" };
    this.payments.set(refunded.providerPaymentId, refunded);
    return refunded;
  }

  async getPayment(providerPaymentId: string): Promise<PaymentRecord | null> {
    return this.payments.get(providerPaymentId) ?? null;
  }

  async getStatus(providerPaymentId: string): Promise<PaymentStatus> {
    const payment = await this.getPayment(providerPaymentId);
    if (!payment) throw new Error(`Sandbox payment not found: ${providerPaymentId}`);
    return payment.status;
  }

  async handleWebhook(payload: unknown): Promise<PaymentRecord | null> {
    if (!payload || typeof payload !== "object") return null;
    const data = payload as { providerPaymentId?: string; status?: PaymentStatus };
    if (!data.providerPaymentId || !data.status) return null;
    const current = await this.getPayment(data.providerPaymentId);
    if (!current) return null;
    const updated = { ...current, status: data.status };
    this.payments.set(updated.providerPaymentId, updated);
    return updated;
  }
}
