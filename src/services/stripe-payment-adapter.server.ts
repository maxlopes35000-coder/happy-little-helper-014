import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentAdapter, PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";

const STRIPE_API = "https://api.stripe.com/v1";
const SIGNATURE_TOLERANCE_SECONDS = 300;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

function formEncode(values: Record<string, string | number | undefined>) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== undefined) body.set(key, String(value));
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
  const payload: any = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message ?? `Stripe request failed (${response.status})`);
  return payload;
}

function mapStripeStatus(status: string): PaymentStatus {
  switch (status) {
    case "succeeded": return "paid";
    case "processing": return "processing";
    case "canceled": return "cancelled";
    case "requires_payment_method":
    case "requires_confirmation":
    case "requires_action": return "pending";
    case "requires_capture": return "processing";
    default: return "pending";
  }
}

function toRecord(payment: any): PaymentRecord {
  return {
    provider: "stripe",
    providerPaymentId: String(payment?.id ?? ""),
    status: mapStripeStatus(String(payment?.status ?? "pending")),
    amount: Number(payment?.amount ?? 0),
    currency: String(payment?.currency ?? "").toUpperCase(),
    raw: payment,
  };
}

function parseSignature(signature: string) {
  const values = new Map<string, string[]>();
  for (const part of signature.split(",")) {
    const [key, value] = part.trim().split("=", 2);
    if (!key || !value) continue;
    values.set(key, [...(values.get(key) ?? []), value]);
  }
  return { timestamp: values.get("t")?.[0], signatures: values.get("v1") ?? [] };
}

export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider = "stripe";

  async connect() { await stripeRequest("/payment_intents?limit=1", { method: "GET" }); }
  async authenticate() { await this.connect(); }

  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const payment = await stripeRequest("/payment_intents", {
      method: "POST",
      headers: { "Idempotency-Key": request.idempotencyKey },
      body: formEncode({
        amount: request.amount,
        currency: request.currency.toLowerCase(),
        description: request.description,
        "metadata[ninja_idempotency_key]": request.idempotencyKey,
        ...Object.fromEntries(Object.entries(request.metadata ?? {}).map(([key, value]) => [`metadata[${key}]`, value])),
      }),
    });
    return toRecord(payment);
  }

  async refundPayment(request: RefundRequest): Promise<PaymentRecord> {
    const refund = await stripeRequest("/refunds", {
      method: "POST",
      body: formEncode({ payment_intent: request.providerPaymentId, amount: request.amount, reason: request.reason }),
    });
    return {
      provider: "stripe",
      providerPaymentId: String(refund?.payment_intent ?? request.providerPaymentId),
      status: refund?.status === "succeeded" ? "refunded" : "processing",
      amount: Number(refund?.amount ?? 0),
      currency: String(refund?.currency ?? "").toUpperCase(),
      raw: refund,
    };
  }

  async getPayment(providerPaymentId: string): Promise<PaymentRecord> {
    return toRecord(await stripeRequest(`/payment_intents/${encodeURIComponent(providerPaymentId)}`, { method: "GET" }));
  }

  async getStatus(providerPaymentId: string) { return (await this.getPayment(providerPaymentId)).status; }

  verifyWebhookSignature(payload: string, signature: string) {
    const secret = requiredEnv("STRIPE_WEBHOOK_SECRET");
    const { timestamp, signatures } = parseSignature(signature);
    if (!timestamp || signatures.length === 0) return false;
    const timestampNumber = Number(timestamp);
    if (!Number.isFinite(timestampNumber) || Math.abs(Math.floor(Date.now() / 1000) - timestampNumber) > SIGNATURE_TOLERANCE_SECONDS) return false;
    const digest = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
    return signatures.some((candidate) => {
      if (candidate.length !== digest.length) return false;
      return timingSafeEqual(Buffer.from(digest), Buffer.from(candidate));
    });
  }

  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> {
    if (typeof payload !== "string") throw new Error("Stripe webhook requires the raw request body");
    if (!signature || !this.verifyWebhookSignature(payload, signature)) throw new Error("Invalid Stripe webhook signature");
    const event: any = JSON.parse(payload);
    const object = event?.data?.object;
    if (!object?.id) return null;
    if (event.type === "payment_intent.succeeded") return toRecord(object);
    if (event.type === "payment_intent.payment_failed") return { ...toRecord(object), status: "failed" };
    if (event.type === "payment_intent.canceled") return { ...toRecord(object), status: "cancelled" };
    return null;
  }
}
