/**
 * Payment provider contract for NINJA PROMAX.
 * Providers remain unverified until credentials and sandbox tests succeed.
 */
export type PaymentStatus =
  | "pending" | "processing" | "paid" | "failed" | "refunded" | "cancelled";

export type PaymentRequest = {
  amount: number;
  currency: string;
  description?: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
};

export type PaymentRecord = {
  provider: string;
  providerPaymentId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  checkoutUrl?: string;
  clientSecret?: string;
  raw?: unknown;
};

export type RefundRequest = {
  providerPaymentId: string;
  amount?: number;
  reason?: string;
};

export interface PaymentAdapter {
  readonly provider: string;
  connect(): Promise<void>;
  authenticate(): Promise<void>;
  createPayment(request: PaymentRequest): Promise<PaymentRecord>;
  refundPayment(request: RefundRequest): Promise<PaymentRecord>;
  getPayment(providerPaymentId: string): Promise<PaymentRecord | null>;
  getStatus(providerPaymentId: string): Promise<PaymentStatus>;
  handleWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null>;
}
