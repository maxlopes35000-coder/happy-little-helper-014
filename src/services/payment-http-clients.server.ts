import type { PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";

const jsonHeaders = { "Content-Type": "application/json" };

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

async function readJson(response: Response) {
  const text = await response.text();
  let body: unknown = undefined;
  try { body = text ? JSON.parse(text) : undefined; } catch { body = text; }
  if (!response.ok) throw new Error(`Payment provider HTTP ${response.status}`);
  return body as Record<string, unknown>;
}

function stripeStatus(value: unknown): PaymentStatus {
  switch (value) {
    case "succeeded": return "paid";
    case "processing": return "processing";
    case "canceled": return "cancelled";
    case "requires_payment_method":
    case "requires_confirmation":
    case "requires_action": return "pending";
    default: return "pending";
  }
}

function mercadoPagoStatus(value: unknown): PaymentStatus {
  switch (value) {
    case "approved": return "paid";
    case "in_process": return "processing";
    case "rejected": return "failed";
    case "refunded": return "refunded";
    case "cancelled": return "cancelled";
    default: return "pending";
  }
}

export function createStripeHttpClient() {
  const secretKey = requireEnv("STRIPE_SECRET_KEY");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const baseUrl = "https://api.stripe.com/v1";
  const auth = `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;

  const request = async (path: string, init: RequestInit = {}) =>
    readJson(await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { Authorization: auth, ...jsonHeaders, ...(init.headers ?? {}) },
    }));

  return {
    async createPaymentIntent(input: PaymentRequest): Promise<PaymentRecord> {
      const body = new URLSearchParams({
        amount: String(Math.round(input.amount)),
        currency: input.currency.toLowerCase(),
        description: input.description ?? "NINJA PROMAX order",
        "metadata[idempotency_key]": input.idempotencyKey,
        ...(input.metadata ?? {}),
      });
      const data = await request("/payment_intents", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": input.idempotencyKey },
        body,
      });
      return { provider: "stripe", providerPaymentId: String(data.id), status: stripeStatus(data.status), amount: Number(data.amount ?? input.amount), currency: String(data.currency ?? input.currency), raw: data };
    },
    async refund(input: RefundRequest): Promise<PaymentRecord> {
      const body = new URLSearchParams({ payment_intent: input.providerPaymentId });
      if (input.amount !== undefined) body.set("amount", String(Math.round(input.amount)));
      const data = await request("/refunds", { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      return { provider: "stripe", providerPaymentId: String(data.payment_intent ?? input.providerPaymentId), status: "refunded", amount: Number(data.amount ?? input.amount ?? 0), currency: String(data.currency ?? ""), raw: data };
    },
    async getPayment(id: string): Promise<PaymentRecord | null> {
      try {
        const data = await request(`/payment_intents/${encodeURIComponent(id)}`);
        return { provider: "stripe", providerPaymentId: String(data.id), status: stripeStatus(data.status), amount: Number(data.amount ?? 0), currency: String(data.currency ?? ""), raw: data };
      } catch { return null; }
    },
    async verifyWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> {
      if (!webhookSecret || !signature) throw new Error("Stripe webhook verification is not configured");
      const raw = typeof payload === "string" ? payload : JSON.stringify(payload);
      const timestamp = signature.split(",").find((part) => part.startsWith("t="))?.slice(2);
      const signed = signature.split(",").filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
      if (!timestamp || signed.length === 0) throw new Error("Invalid Stripe webhook signature");
      const age = Math.abs(Date.now() / 1000 - Number(timestamp));
      if (!Number.isFinite(age) || age > 300) throw new Error("Expired Stripe webhook signature");
      const { createHmac, timingSafeEqual } = await import("node:crypto");
      const expected = createHmac("sha256", webhookSecret).update(`${timestamp}.${raw}`).digest("hex");
      if (!signed.some((candidate) => candidate.length === expected.length && timingSafeEqual(Buffer.from(candidate), Buffer.from(expected)))) throw new Error("Invalid Stripe webhook signature");
      const event = (typeof payload === "string" ? JSON.parse(payload) : payload) as { type?: string; data?: { object?: Record<string, unknown> } };
      const object = event.data?.object;
      if (!object || typeof object !== "object") return null;
      const paymentIntentId = String(object.id ?? "");
      if (!paymentIntentId) return null;
      return { provider: "stripe", providerPaymentId: paymentIntentId, status: stripeStatus(object.status), amount: Number(object.amount ?? 0), currency: String(object.currency ?? ""), raw: event };
    },
  };
}

export function createMercadoPagoHttpClient() {
  const accessToken = requireEnv("MERCADOPAGO_ACCESS_TOKEN");
  const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const baseUrl = "https://api.mercadopago.com";

  const request = async (path: string, init: RequestInit = {}) =>
    readJson(await fetch(`${baseUrl}${path}`, { ...init, headers: { Authorization: `Bearer ${accessToken}`, ...jsonHeaders, ...(init.headers ?? {}) } }));

  return {
    async createPayment(input: PaymentRequest): Promise<PaymentRecord> {
      const data = await request("/v1/payments", {
        method: "POST",
        headers: { "X-Idempotency-Key": input.idempotencyKey },
        body: JSON.stringify({ transaction_amount: Number((input.amount / 100).toFixed(2)), description: input.description ?? "NINJA PROMAX order", metadata: input.metadata ?? {}, external_reference: input.idempotencyKey }),
      });
      return { provider: "mercado_pago", providerPaymentId: String(data.id), status: mercadoPagoStatus(data.status), amount: Math.round(Number(data.transaction_amount ?? 0) * 100), currency: String(data.currency_id ?? input.currency), raw: data };
    },
    async refund(input: RefundRequest): Promise<PaymentRecord> {
      const data = await request(`/v1/payments/${encodeURIComponent(input.providerPaymentId)}/refunds`, { method: "POST", ...(input.amount !== undefined ? { body: JSON.stringify({ amount: Number((input.amount / 100).toFixed(2)) }) } : {}) });
      return { provider: "mercado_pago", providerPaymentId: String(data.payment_id ?? input.providerPaymentId), status: "refunded", amount: Math.round(Number(data.amount ?? input.amount ?? 0) * 100), currency: String(data.currency_id ?? "BRL"), raw: data };
    },
    async getPayment(id: string): Promise<PaymentRecord | null> {
      try {
        const data = await request(`/v1/payments/${encodeURIComponent(id)}`);
        return { provider: "mercado_pago", providerPaymentId: String(data.id), status: mercadoPagoStatus(data.status), amount: Math.round(Number(data.transaction_amount ?? 0) * 100), currency: String(data.currency_id ?? "BRL"), raw: data };
      } catch { return null; }
    },
    async verifyWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> {
      if (!webhookSecret || !signature) throw new Error("Mercado Pago webhook verification is not configured");
      const { createHmac, timingSafeEqual } = await import("node:crypto");
      const parts = new Map(signature.split(",").map((part) => part.trim().split("=", 2) as [string, string]));
      const ts = parts.get("ts");
      const v1 = parts.get("v1");
      const event = (typeof payload === "string" ? JSON.parse(payload) : payload) as { data?: { id?: string | number }; id?: string | number };
      const id = String(event.data?.id ?? event.id ?? "");
      if (!ts || !v1 || !id) throw new Error("Invalid Mercado Pago webhook signature");
      const manifest = `id:${id};request-id:${parts.get("x-request-id") ?? ""};ts:${ts};`;
      const expected = createHmac("sha256", webhookSecret).update(manifest).digest("hex");
      if (expected.length !== v1.length || !timingSafeEqual(Buffer.from(v1), Buffer.from(expected))) throw new Error("Invalid Mercado Pago webhook signature");
      return this.getPayment(id);
    },
  };
}
