import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

const jsonHeaders = { "Content-Type": "application/json" };
type JsonRecord = Record<string, unknown>;

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function parseJsonResponse(response: Response, body: string): JsonRecord {
  try {
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Payment provider returned a non-object JSON response");
    }
    return parsed as JsonRecord;
  } catch (error) {
    if (error instanceof Error && error.message.includes("non-object")) throw error;
    throw new Error(`Payment provider returned invalid JSON (${response.status})`);
  }
}

function assertOk(response: Response, body: string, provider: string) {
  if (!response.ok) {
    throw new Error(`${provider} API error ${response.status}: ${body.slice(0, 500)}`);
  }
}

function asStatus(value: unknown): PaymentStatus {
  const normalized = String(value ?? "").toLowerCase();
  if (["approved", "paid", "succeeded"].includes(normalized)) return "paid";
  if (["refunded", "partially_refunded"].includes(normalized)) return "refunded";
  if (["cancelled", "canceled"].includes(normalized)) return "cancelled";
  if (["rejected", "failed", "cancelled_by_payer"].includes(normalized)) return "failed";
  if (["in_process", "in_mediation", "processing"].includes(normalized)) return "processing";
  return "pending";
}

function stripeRecord(data: JsonRecord): PaymentRecord {
  return {
    provider: "stripe",
    providerPaymentId: String(data.id),
    status: asStatus(data.status),
    amount: Number(data.amount ?? 0) / 100,
    currency: String(data.currency ?? "").toUpperCase(),
    raw: data,
  };
}

function mpRecord(data: JsonRecord): PaymentRecord {
  return {
    provider: "mercadopago",
    providerPaymentId: String(data.id),
    status: asStatus(data.status),
    amount: Number(data.transaction_amount ?? 0),
    currency: String(data.currency_id ?? "").toUpperCase(),
    raw: data,
  };
}

export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider = "stripe";
  private readonly baseUrl = "https://api.stripe.com/v1";

  async connect() {
    await this.getAccount();
  }

  async authenticate() {
    await this.getAccount();
  }

  private async request(path: string, init: RequestInit = {}): Promise<JsonRecord> {
    const key = requiredEnv("STRIPE_SECRET_KEY");
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        ...init.headers,
      },
    });
    const body = await response.text();
    assertOk(response, body, "Stripe");
    return parseJsonResponse(response, body);
  }

  private getAccount() {
    return this.request("/account", { method: "GET" });
  }

  async createPayment(request: PaymentRequest) {
    const params = new URLSearchParams({
      amount: String(Math.round(request.amount * 100)),
      currency: request.currency.toLowerCase(),
      description: request.description ?? "NINJA PROMAX payment",
      "metadata[ninja_idempotency_key]": request.idempotencyKey,
    });
    for (const [key, value] of Object.entries(request.metadata ?? {})) {
      params.set(`metadata[${key}]`, value);
    }
    const data = await this.request("/payment_intents", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": request.idempotencyKey },
      body: params,
    });
    return stripeRecord(data);
  }

  async refundPayment(request: RefundRequest) {
    const params = new URLSearchParams({ payment_intent: request.providerPaymentId });
    if (request.amount != null) params.set("amount", String(Math.round(request.amount * 100)));
    if (request.reason) params.set("metadata[refund_reason]", request.reason);
    const data = await this.request("/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });
    return stripeRecord({ ...data, status: data.status === "succeeded" ? "refunded" : data.status });
  }

  async getPayment(providerPaymentId: string) {
    const data = await this.request(`/payment_intents/${encodeURIComponent(providerPaymentId)}`);
    return stripeRecord(data);
  }

  async getStatus(providerPaymentId: string) {
    const record = await this.getPayment(providerPaymentId);
    return record?.status ?? "pending";
  }

  async handleWebhook(payload: unknown, signature?: string) {
    const secret = requiredEnv("STRIPE_WEBHOOK_SECRET");
    if (!signature) throw new Error("Stripe webhook signature is required");
    if (typeof payload !== "string") throw new Error("Stripe webhook verification requires the raw request body");

    const timestamp = signature.match(/(?:^|,)t=(\d+)/)?.[1];
    const provided = signature.match(/(?:^|,)v1=([a-f0-9]+)/)?.[1];
    if (!timestamp || !provided) throw new Error("Invalid Stripe-Signature header");
    const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
    const valid = timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    if (!valid) throw new Error("Invalid Stripe webhook signature");

    const event = JSON.parse(payload) as JsonRecord;
    const object = event.data && typeof event.data === "object" && !Array.isArray(event.data) ? event.data as JsonRecord : undefined;
    if (!object?.id) return null;
    return stripeRecord(object);
  }
}

export class MercadoPagoPaymentAdapter implements PaymentAdapter {
  readonly provider = "mercadopago";
  private readonly baseUrl = "https://api.mercadopago.com";

  async connect() {
    await this.getAccount();
  }

  async authenticate() {
    await this.getAccount();
  }

  private async request(path: string, init: RequestInit = {}): Promise<JsonRecord> {
    const token = requiredEnv("MERCADOPAGO_ACCESS_TOKEN");
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...jsonHeaders, ...init.headers },
    });
    const body = await response.text();
    assertOk(response, body, "Mercado Pago");
    return parseJsonResponse(response, body);
  }

  private getAccount() {
    return this.request("/users/me", { method: "GET" });
  }

  async createPayment(request: PaymentRequest) {
    const paymentMethodId = request.metadata?.payment_method_id;
    const payerEmail = request.metadata?.payer_email;
    if (!paymentMethodId || !payerEmail) {
      throw new Error("Mercado Pago payment requires metadata.payment_method_id and metadata.payer_email");
    }
    const data = await this.request("/v1/payments", {
      method: "POST",
      headers: { "X-Idempotency-Key": request.idempotencyKey },
      body: JSON.stringify({
        transaction_amount: request.amount,
        description: request.description ?? "NINJA PROMAX payment",
        payment_method_id: paymentMethodId,
        payer: { email: payerEmail },
        external_reference: request.idempotencyKey,
        metadata: request.metadata,
      }),
    });
    return mpRecord(data);
  }

  async refundPayment(request: RefundRequest) {
    const path = `/v1/payments/${encodeURIComponent(request.providerPaymentId)}/refunds`;
    const data = await this.request(path, {
      method: "POST",
      ...(request.amount == null ? {} : { body: JSON.stringify({ amount: request.amount }) }),
    });
    return mpRecord({ ...data, status: "refunded" });
  }

  async getPayment(providerPaymentId: string) {
    const data = await this.request(`/v1/payments/${encodeURIComponent(providerPaymentId)}`);
    return mpRecord(data);
  }

  async getStatus(providerPaymentId: string) {
    const record = await this.getPayment(providerPaymentId);
    return record?.status ?? "pending";
  }

  async handleWebhook(payload: unknown, signature?: string) {
    const secret = requiredEnv("MERCADOPAGO_WEBHOOK_SECRET");
    if (!signature) throw new Error("Mercado Pago webhook signature is required");
    if (typeof payload !== "string") throw new Error("Mercado Pago webhook verification requires the raw request body");

    const [tsPart, v1Part] = signature.split(",").map((part) => part.trim());
    const ts = tsPart?.startsWith("ts=") ? tsPart.slice(3) : "";
    const v1 = v1Part?.startsWith("v1=") ? v1Part.slice(3) : "";
    if (!ts || !v1) throw new Error("Invalid Mercado Pago signature header");

    const event = JSON.parse(payload) as JsonRecord;
    const eventData = event.data && typeof event.data === "object" && !Array.isArray(event.data) ? event.data as JsonRecord : undefined;
    const dataId = String(eventData?.id ?? "");
    const requestId = "";
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const expected = createHmac("sha256", secret).update(manifest).digest("hex");
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(v1))) throw new Error("Invalid Mercado Pago webhook signature");

    if (!dataId) return null;
    return this.getPayment(dataId);
  }
}
