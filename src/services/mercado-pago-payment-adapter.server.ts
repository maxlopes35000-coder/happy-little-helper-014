import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentAdapter, PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";

const MP_API = "https://api.mercadopago.com";
type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord { return typeof value === "object" && value !== null; }
function requiredEnv(name: string) { const value = process.env[name]; if (!value) throw new Error(`Missing server environment variable: ${name}`); return value; }
async function mercadoPagoRequest(path: string, init: RequestInit = {}): Promise<JsonRecord> {
  const token = requiredEnv("MERCADOPAGO_ACCESS_TOKEN"); const response = await fetch(`${MP_API}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const payload: unknown = await response.json().catch(() => null); if (!response.ok) throw new Error(`${isRecord(payload) && typeof payload.message === "string" ? payload.message : "Mercado Pago request failed"} (${response.status})`); return isRecord(payload) ? payload : {};
}
function mapStatus(status: string): PaymentStatus { switch (status) { case "approved": return "paid"; case "in_process": case "pending": return "processing"; case "rejected": return "failed"; case "cancelled": case "canceled": return "cancelled"; case "refunded": return "refunded"; default: return "pending"; } }
function toRecord(payment: JsonRecord): PaymentRecord { return { provider: "mercado_pago", providerPaymentId: String(payment.id ?? ""), status: mapStatus(String(payment.status ?? "pending")), amount: Math.round(Number(payment.transaction_amount ?? 0) * 100), currency: String(payment.currency_id ?? "").toUpperCase(), raw: payment }; }
export class MercadoPagoPaymentAdapter implements PaymentAdapter {
  readonly provider = "mercado_pago";
  async connect() { await mercadoPagoRequest("/v1/payment_methods", { method: "GET" }); }
  async authenticate() { await this.connect(); }
  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const metadata = request.metadata ?? {};
    const origin = metadata["checkout_origin"] ?? process.env["PUBLIC_APP_URL"] ?? "http://localhost:3000";
    const preference = await mercadoPagoRequest("/checkout/preferences", {
      method: "POST",
      headers: { "X-Idempotency-Key": request.idempotencyKey },
      body: JSON.stringify({
        items: [{
          id: metadata["offer_id"] ?? metadata["order_id"] ?? request.idempotencyKey,
          title: request.description ?? "NINJA PROMAX",
          quantity: 1,
          currency_id: request.currency,
          unit_price: request.amount / 100,
        }],
        external_reference: request.idempotencyKey,
        metadata,
        back_urls: {
          success: `${origin}/checkout?payment=success&order_id=${encodeURIComponent(metadata["order_id"] ?? "")}&offer_id=${encodeURIComponent(metadata["offer_id"] ?? "")}`,
          failure: `${origin}/checkout?payment=failed&order_id=${encodeURIComponent(metadata["order_id"] ?? "")}`,
          pending: `${origin}/checkout?payment=pending&order_id=${encodeURIComponent(metadata["order_id"] ?? "")}`,
        },
        auto_return: "approved",
      }),
    });
    return {
      ...toRecord({ id: String(preference.id ?? ""), status: "pending", transaction_amount: request.amount / 100, currency_id: request.currency }),
      ...(typeof preference.init_point === "string" ? { checkoutUrl: preference.init_point } : typeof preference.sandbox_init_point === "string" ? { checkoutUrl: preference.sandbox_init_point } : {}),
      raw: preference,
    };
  }
  async refundPayment(request: RefundRequest): Promise<PaymentRecord> { const headers = { "X-Idempotency-Key": `refund-${request.providerPaymentId}-${request.amount ?? "full"}` }; const init: RequestInit = { method: "POST", headers, ...(request.amount === undefined ? {} : { body: JSON.stringify({ amount: request.amount / 100 }) }) }; const refund = await mercadoPagoRequest(`/v1/payments/${encodeURIComponent(request.providerPaymentId)}/refunds`, init); return { provider: "mercado_pago", providerPaymentId: request.providerPaymentId, status: "refunded", amount: Math.round(Number(refund.amount ?? (request.amount ?? 0) / 100) * 100), currency: String(refund.currency_id ?? "").toUpperCase(), raw: refund }; }
  async getPayment(providerPaymentId: string): Promise<PaymentRecord> { return toRecord(await mercadoPagoRequest(`/v1/payments/${encodeURIComponent(providerPaymentId)}`, { method: "GET" })); }
  async getStatus(providerPaymentId: string) { return (await this.getPayment(providerPaymentId)).status; }
  verifyWebhookSignature(payload: string, signature: string, requestId: string) { const secret = requiredEnv("MERCADOPAGO_WEBHOOK_SECRET"); const params = Object.fromEntries(signature.split(",").map((item) => item.trim().split("=", 2) as [string, string])); const ts = params["ts"]; const v1 = params["v1"]; if (!ts || !v1) return false; let dataId = ""; try { const parsed: unknown = JSON.parse(payload); if (isRecord(parsed)) dataId = String(parsed.data && isRecord(parsed.data) ? parsed.data.id ?? "" : parsed.id ?? ""); } catch { return false; } const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`; const digest = createHmac("sha256", secret).update(manifest).digest("hex"); if (digest.length !== v1.length) return false; return timingSafeEqual(Buffer.from(digest), Buffer.from(v1)); }
  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> { if (!isRecord(payload)) throw new Error("Mercado Pago webhook requires rawBody, signature and requestId"); const rawBody = typeof payload.rawBody === "string" ? payload.rawBody : undefined; const webhookSignature = typeof payload.signature === "string" ? payload.signature : signature; const requestId = typeof payload.requestId === "string" ? payload.requestId : undefined; if (!rawBody || !webhookSignature || !requestId || !this.verifyWebhookSignature(rawBody, webhookSignature, requestId)) throw new Error("Invalid Mercado Pago webhook signature"); const event: unknown = JSON.parse(rawBody); const providerPaymentId = isRecord(event) && isRecord(event.data) ? event.data.id : undefined; if (!providerPaymentId) return null; return this.getPayment(String(providerPaymentId)); }
}
