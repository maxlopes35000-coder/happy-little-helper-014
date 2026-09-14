import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

/**
 * Server-side HTTP helpers for official payment APIs.
 * Secrets are read only from server environment variables; never expose them to the browser.
 */
function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server payment credential: ${name}`);
  return value;
}

async function requestJson(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const text = await response.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!response.ok) {
    throw new Error(`Payment API request failed (${response.status})`);
  }
  return body as Record<string, unknown>;
}

function statusFromProvider(value: unknown): PaymentStatus {
  const status = String(value ?? "pending").toLowerCase();
  if (["paid", "approved", "succeeded", "success"].includes(status)) return "paid";
  if (["failed", "rejected", "error"].includes(status)) return "failed";
  if (["refunded", "refunded_partially"].includes(status)) return "refunded";
  if (["cancelled", "canceled"].includes(status)) return "cancelled";
  if (["processing", "in_process", "in_mediation"].includes(status)) return "processing";
  return "pending";
}

export class StripeHttpAdapter implements PaymentAdapter {
  readonly provider = "stripe";
  private readonly baseUrl = "https://api.stripe.com/v1";

  private headers() {
    return { Authorization: `Bearer ${requireEnv("STRIPE_SECRET_KEY")}` };
  }

  async connect() { await requestJson(`${this.baseUrl}/balance`, { headers: this.headers() }); }
  async authenticate() { await this.connect(); }

  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const body = new URLSearchParams({
      amount: String(request.amount),
      currency: request.currency.toLowerCase(),
      description: request.description ?? "NINJA PROMAX order",
      "metadata[idempotency_key]": request.idempotencyKey,
    });
    for (const [key, value] of Object.entries(request.metadata ?? {})) body.set(`metadata[${key}]`, value);
    const result = await requestJson(`${this.baseUrl}/payment_intents`, {
      method: "POST",
      headers: { ...this.headers(), "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": request.idempotencyKey },
      body,
    });
    return {
      provider: this.provider,
      providerPaymentId: String(result.id),
      status: statusFromProvider(result.status),
      amount: Number(result.amount ?? request.amount),
      currency: String(result.currency ?? request.currency),
      raw: result,
    };
  }

  async refundPayment(request: RefundRequest): Promise<PaymentRecord> {
    const body = new URLSearchParams({ payment_intent: request.providerPaymentId });
    if (request.amount !== undefined) body.set("amount", String(request.amount));
    if (request.reason) body.set("metadata[reason]", request.reason);
    const result = await requestJson(`${this.baseUrl}/refunds`, {
      method: "POST", headers: { ...this.headers(), "Content-Type": "application/x-www-form-urlencoded" }, body,
    });
    return { provider: this.provider, providerPaymentId: String(result.payment_intent ?? request.providerPaymentId), status: "refunded", amount: Number(result.amount ?? request.amount ?? 0), currency: String(result.currency ?? ""), raw: result };
  }

  async getPayment(providerPaymentId: string) {
    const result = await requestJson(`${this.baseUrl}/payment_intents/${encodeURIComponent(providerPaymentId)}`, { headers: this.headers() });
    return { provider: this.provider, providerPaymentId, status: statusFromProvider(result.status), amount: Number(result.amount ?? 0), currency: String(result.currency ?? ""), raw: result };
  }

  async getStatus(providerPaymentId: string) { return (await this.getPayment(providerPaymentId)).status; }

  async handleWebhook(_payload: unknown, _signature?: string) {
    throw new Error("Stripe webhook verification must run in a server route with the raw request body before dispatching to this adapter");
  }
}

export class MercadoPagoHttpAdapter implements PaymentAdapter {
  readonly provider = "mercadopago";
  private readonly baseUrl = "https://api.mercadopago.com";

  private headers() {
    return { Authorization: `Bearer ${requireEnv("MERCADOPAGO_ACCESS_TOKEN")}`, "Content-Type": "application/json" };
  }

  async connect() { await requestJson(`${this.baseUrl}/v1/payment_methods`, { headers: this.headers() }); }
  async authenticate() { await this.connect(); }

  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const result = await requestJson(`${this.baseUrl}/v1/payments`, {
      method: "POST",
      headers: { ...this.headers(), "X-Idempotency-Key": request.idempotencyKey },
      body: JSON.stringify({ transaction_amount: request.amount / 100, description: request.description ?? "NINJA PROMAX order", currency_id: request.currency.toUpperCase(), external_reference: request.idempotencyKey, metadata: request.metadata ?? {} }),
    });
    return { provider: this.provider, providerPaymentId: String(result.id), status: statusFromProvider(result.status), amount: Math.round(Number(result.transaction_amount ?? request.amount / 100) * 100), currency: String(result.currency_id ?? request.currency), raw: result };
  }

  async refundPayment(request: RefundRequest): Promise<PaymentRecord> {
    const body = request.amount === undefined ? undefined : JSON.stringify({ amount: request.amount / 100 });
    const result = await requestJson(`${this.baseUrl}/v1/payments/${encodeURIComponent(request.providerPaymentId)}/refunds`, { method: "POST", headers: { ...this.headers(), "X-Idempotency-Key": `refund_${request.providerPaymentId}` }, body });
    return { provider: this.provider, providerPaymentId: request.providerPaymentId, status: "refunded", amount: Math.round(Number(result.amount ?? 0) * 100), currency: String(result.currency_id ?? ""), raw: result };
  }

  async getPayment(providerPaymentId: string) {
    const result = await requestJson(`${this.baseUrl}/v1/payments/${encodeURIComponent(providerPaymentId)}`, { headers: this.headers() });
    return { provider: this.provider, providerPaymentId, status: statusFromProvider(result.status), amount: Math.round(Number(result.transaction_amount ?? 0) * 100), currency: String(result.currency_id ?? ""), raw: result };
  }

  async getStatus(providerPaymentId: string) { return (await this.getPayment(providerPaymentId)).status; }

  async handleWebhook(_payload: unknown, _signature?: string) {
    throw new Error("Mercado Pago webhook signature validation must run in a server route before dispatching to this adapter");
  }
}
