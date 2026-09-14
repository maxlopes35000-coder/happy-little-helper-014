import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

const STRIPE_API = "https://api.stripe.com/v1";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

function formEncode(values: Record<string, string | number | undefined>) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) body.set(key, String(value));
  }
  return body;
}

async function stripeRequest(path: string, init: RequestInit = {}) {
  const secret = requiredEnv("STRIPE_SECRET_KEY");
  const response = await fetch(`${STRIPE_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(init.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.error?.message ?? `Stripe request failed (${response.status})`;
    throw new Error(message);
  }
  return payload;
}

function mapStripeStatus(status: string): PaymentStatus {
  switch (status) {
    case "succeeded": return "paid";
    case "processing": return "processing";
    case "requires_payment_method":
    case "canceled": return status === "canceled" ? "cancelled" : "pending";
    default: return "pending";
  }
}

function toRecord(payment: any): PaymentRecord {
  return {
    provider: "stripe",
    providerPaymentId: String(payment.id),
    status: mapStripeStatus(String(payment.status)),
    amount: Number(payment.amount ?? 0) / 100,
    currency: String(payment.currency ?? "").toUpperCase(),
    raw: payment,
  };
}

/** Server-only Stripe adapter. Never import this module from client code. */
export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider = "stripe";

  async connect() {
    await stripeRequest("/payment_intents?limit=1", { method: "GET" });
  }

  async authenticate() {
    await this.connect();
  }

  async createPayment(request: PaymentRequest) {
    const payment = await stripeRequest("/payment_intents", {
      method: "POST",
      headers: { "Idempotency-Key": request.idempotencyKey },
      body: formEncode({
        amount: Math.round(request.amount * 100),
        currency: request.currency.toLowerCase(),
        description: request.description,
        "metadata[ninja_idempotency_key]": request.idempotencyKey,
        ...Object.fromEntries(Object.entries(request.metadata ?? {}).map(([key, value]) => [`metadata[${key}]`, value])),
      }),
    });
    return toRecord(payment);
  }

  async refundPayment(request: RefundRequest) {
    const refund = await stripeRequest("/refunds", {
      method: "POST",
      body: formEncode({
        payment_intent: request.providerPaymentId,
        amount: request.amount === undefined ? undefined : Math.round(request.amount * 100),
        reason: request.reason,
      }),
    });
    return {
      provider: "stripe",
      providerPaymentId: String(refund.payment_intent ?? request.providerPaymentId),
      status: refund.status === "succeeded" ? "refunded" : "processing",
      amount: Number(refund.amount ?? 0) / 100,
      currency: String(refund.currency ?? "").toUpperCase(),
      raw: refund,
    } satisfies PaymentRecord;
  }

  async getPayment(providerPaymentId: string) {
    const payment = await stripeRequest(`/payment_intents/${encodeURIComponent(providerPaymentId)}`, { method: "GET" });
    return toRecord(payment);
  }

  async getStatus(providerPaymentId: string) {
    const payment = await this.getPayment(providerPaymentId);
    return payment?.status ?? "pending";
  }

  verifyWebhookSignature(payload: string, signature: string) {
    const secret = requiredEnv("STRIPE_WEBHOOK_SECRET");
    const parts = Object.fromEntries(signature.split(",").map((item) => item.split("=", 2) as [string, string]));
    const timestamp = parts.t;
    const expected = parts.v1;
    if (!timestamp || !expected) return false;
    const signedPayload = `${timestamp}.${payload}`;
    const digest = createHmac("sha256", secret).update(signedPayload).digest("hex");
    if (digest.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(digest), Buffer.from(expected));
  }

  async handleWebhook(payload: unknown, signature?: string) {
    if (typeof payload !== "string") throw new Error("Stripe webhook requires the raw request body");
    if (!signature || !this.verifyWebhookSignature(payload, signature)) {
      throw new Error("Invalid Stripe webhook signature");
    }
    const event = JSON.parse(payload);
    const object = event?.data?.object;
    if (!object?.id) return null;
    if (event.type === "payment_intent.succeeded") return toRecord(object);
    if (event.type === "payment_intent.payment_failed") return { ...toRecord(object), status: "failed" };
    if (event.type === "payment_intent.canceled") return { ...toRecord(object), status: "cancelled" };
    return null;
  }
}
