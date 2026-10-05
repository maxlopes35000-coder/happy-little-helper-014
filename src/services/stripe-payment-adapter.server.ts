import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentAdapter, PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";
const STRIPE_API = "https://api.stripe.com/v1"; const SIGNATURE_TOLERANCE_SECONDS = 300; type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord { return typeof value === "object" && value !== null; }
function requiredEnv(name: string) { const value = process.env[name]; if (!value) throw new Error(`Missing server environment variable: ${name}`); return value; }
function formEncode(values: Record<string, string | number | undefined>) { const body = new URLSearchParams(); for (const [key, value] of Object.entries(values)) if (value !== undefined) body.set(key, String(value)); return body; }
async function stripeRequest(path: string, init: RequestInit = {}): Promise<JsonRecord> { const secret = requiredEnv("STRIPE_SECRET_KEY"); const response = await fetch(`${STRIPE_API}${path}`, { ...init, headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/x-www-form-urlencoded", ...(init.headers ?? {}) } }); const payload: unknown = await response.json().catch(() => null); if (!response.ok) throw new Error(`${isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === "string" ? payload.error.message : "Stripe request failed"} (${response.status})`); return isRecord(payload) ? payload : {}; }
function mapStripeStatus(status: string): PaymentStatus { switch (status) { case "succeeded": return "paid"; case "processing": return "processing"; case "canceled": return "cancelled"; case "requires_payment_method": case "requires_confirmation": case "requires_action": return "pending"; case "requires_capture": return "processing"; default: return "pending"; } }
function toRecord(payment: JsonRecord): PaymentRecord { return { provider: "stripe", providerPaymentId: String(payment.id ?? ""), status: mapStripeStatus(String(payment.status ?? "pending")), amount: Number(payment.amount ?? 0), currency: String(payment.currency ?? "").toUpperCase(), raw: payment }; }
function parseSignature(signature: string) { const values = new Map<string, string[]>(); for (const part of signature.split(",")) { const [key, value] = part.trim().split("=", 2); if (!key || !value) continue; values.set(key, [...(values.get(key) ?? []), value]); } return { timestamp: values.get("t")?.[0], signatures: values.get("v1") ?? [] }; }
export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider = "stripe"; async connect() { await stripeRequest("/payment_intents?limit=1", { method: "GET" }); } async authenticate() { await this.connect(); }
  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const metadata = request.metadata ?? {};
    const origin = metadata["checkout_origin"] ?? process.env["PUBLIC_APP_URL"] ?? "http://localhost:3000";
    const mode = metadata["billing_interval"] && metadata["billing_interval"] !== "one_time" ? "subscription" : "payment";
    const interval = metadata["billing_interval"] === "year" ? "year" : metadata["billing_interval"] === "week" ? "week" : "month";
    const intervalCount = metadata["billing_interval"] === "quarter" ? 3 : 1;
    const session = await stripeRequest("/checkout/sessions", {
      method: "POST",
      headers: { "Idempotency-Key": request.idempotencyKey },
      body: formEncode({
        mode,
        success_url: `${origin}/checkout?payment=success&order_id=${encodeURIComponent(metadata["order_id"] ?? "")}&offer_id=${encodeURIComponent(metadata["offer_id"] ?? "")}`,
        cancel_url: `${origin}/checkout?payment=cancelled&order_id=${encodeURIComponent(metadata["order_id"] ?? "")}`,
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": request.currency.toLowerCase(),
        "line_items[0][price_data][unit_amount]": request.amount,
        "line_items[0][price_data][product_data][name]": request.description ?? "NINJA PROMAX",
        ...(mode === "subscription"
          ? {
              "subscription_data[metadata][order_id]": metadata["order_id"],
              "subscription_data[metadata][project_id]": metadata["project_id"],
              "subscription_data[metadata][offer_id]": metadata["offer_id"],
            }
          : {
              "payment_intent_data[metadata][order_id]": metadata["order_id"],
              "payment_intent_data[metadata][project_id]": metadata["project_id"],
              "payment_intent_data[metadata][offer_id]": metadata["offer_id"],
            }),
        ...(mode === "subscription" ? {
          "line_items[0][price_data][recurring][interval]": interval,
          "line_items[0][price_data][recurring][interval_count]": intervalCount,
        } : {}),
        "integration_identifier": `ninja_promax_${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`,
        "metadata[ninja_idempotency_key]": request.idempotencyKey,
        "metadata[order_id]": metadata["order_id"],
        ...Object.fromEntries(Object.entries(metadata).map(([key, value]) => [`metadata[${key}]`, value])),
      }),
    });
    return {
      ...toRecord({ id: String(session.id ?? ""), status: "open", amount: request.amount, currency: request.currency }),
      ...(typeof session.url === "string" ? { checkoutUrl: session.url } : {}),
      raw: session,
    };
  }
  async refundPayment(request: RefundRequest): Promise<PaymentRecord> { const refund = await stripeRequest("/refunds", { method: "POST", body: formEncode({ payment_intent: request.providerPaymentId, amount: request.amount, reason: request.reason }) }); return { provider: "stripe", providerPaymentId: String(refund.payment_intent ?? request.providerPaymentId), status: refund.status === "succeeded" ? "refunded" : "processing", amount: Number(refund.amount ?? 0), currency: String(refund.currency ?? "").toUpperCase(), raw: refund }; }
  async getPayment(providerPaymentId: string): Promise<PaymentRecord> { return toRecord(await stripeRequest(`/payment_intents/${encodeURIComponent(providerPaymentId)}`, { method: "GET" })); } async getStatus(providerPaymentId: string) { return (await this.getPayment(providerPaymentId)).status; }
  verifyWebhookSignature(payload: string, signature: string) { const secret = requiredEnv("STRIPE_WEBHOOK_SECRET"); const { timestamp, signatures } = parseSignature(signature); if (!timestamp || signatures.length === 0) return false; const timestampNumber = Number(timestamp); if (!Number.isFinite(timestampNumber) || Math.abs(Math.floor(Date.now() / 1000) - timestampNumber) > SIGNATURE_TOLERANCE_SECONDS) return false; const digest = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex"); return signatures.some((candidate) => candidate.length === digest.length && timingSafeEqual(Buffer.from(digest), Buffer.from(candidate))); }
  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> { if (typeof payload !== "string") throw new Error("Stripe webhook requires the raw request body"); if (!signature || !this.verifyWebhookSignature(payload, signature)) throw new Error("Invalid Stripe webhook signature"); const event: unknown = JSON.parse(payload); if (!isRecord(event) || !isRecord(event.data) || !isRecord(event.data.object)) return null; const object = event.data.object; if (!object.id) return null; if (event.type === "payment_intent.succeeded") return toRecord(object); if (event.type === "payment_intent.payment_failed") return { ...toRecord(object), status: "failed" }; if (event.type === "payment_intent.canceled") return { ...toRecord(object), status: "cancelled" }; return null; }
}
