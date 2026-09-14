import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentAdapter, PaymentRecord, PaymentRequest, PaymentStatus, RefundRequest } from "./payment-adapter";

const MP_API = "https://api.mercadopago.com";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

async function mercadoPagoRequest(path: string, init: RequestInit = {}) {
  const token = requiredEnv("MERCADOPAGO_ACCESS_TOKEN");
  const response = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const payload: any = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message ?? `Mercado Pago request failed (${response.status})`);
  return payload;
}

function mapStatus(status: string): PaymentStatus {
  switch (status) {
    case "approved": return "paid";
    case "in_process":
    case "pending": return "processing";
    case "rejected": return "failed";
    case "cancelled":
    case "canceled": return "cancelled";
    case "refunded": return "refunded";
    default: return "pending";
  }
}

function toRecord(payment: any): PaymentRecord {
  return {
    provider: "mercado_pago",
    providerPaymentId: String(payment?.id ?? ""),
    status: mapStatus(String(payment?.status ?? "pending")),
    // NINJA PROMAX stores monetary values in minor units (cents), like Stripe.
    amount: Math.round(Number(payment?.transaction_amount ?? 0) * 100),
    currency: String(payment?.currency_id ?? "").toUpperCase(),
    raw: payment,
  };
}

export class MercadoPagoPaymentAdapter implements PaymentAdapter {
  readonly provider = "mercado_pago";

  async connect() {
    await mercadoPagoRequest("/v1/payment_methods", { method: "GET" });
  }

  async authenticate() {
    await this.connect();
  }

  async createPayment(request: PaymentRequest): Promise<PaymentRecord> {
    const metadata = request.metadata ?? {};
    const payerEmail = metadata["payer_email"];
    const token = metadata["card_token"];
    const paymentMethodId = metadata["payment_method_id"];
    if (!token || !paymentMethodId || !payerEmail) {
      throw new Error("Mercado Pago payment requires metadata: card_token, payment_method_id and payer_email");
    }

    const payment = await mercadoPagoRequest("/v1/payments", {
      method: "POST",
      headers: { "X-Idempotency-Key": request.idempotencyKey },
      body: JSON.stringify({
        transaction_amount: request.amount / 100,
        description: request.description ?? "NINJA PROMAX payment",
        payment_method_id: paymentMethodId,
        token,
        installments: Number(metadata["installments"] ?? 1),
        payer: { email: payerEmail },
        external_reference: request.idempotencyKey,
        metadata,
      }),
    });
    return toRecord(payment);
  }

  async refundPayment(request: RefundRequest): Promise<PaymentRecord> {
    const headers = { "X-Idempotency-Key": `refund-${request.providerPaymentId}-${request.amount ?? "full"}` };
    const init: RequestInit = {
      method: "POST",
      headers,
      ...(request.amount === undefined ? {} : { body: JSON.stringify({ amount: request.amount / 100 }) }),
    };
    const refund = await mercadoPagoRequest(`/v1/payments/${encodeURIComponent(request.providerPaymentId)}/refunds`, init);
    return {
      provider: "mercado_pago",
      providerPaymentId: request.providerPaymentId,
      status: "refunded",
      amount: Math.round(Number(refund?.amount ?? (request.amount ?? 0) / 100) * 100),
      currency: String(refund?.currency_id ?? "").toUpperCase(),
      raw: refund,
    };
  }

  async getPayment(providerPaymentId: string): Promise<PaymentRecord> {
    return toRecord(await mercadoPagoRequest(`/v1/payments/${encodeURIComponent(providerPaymentId)}`, { method: "GET" }));
  }

  async getStatus(providerPaymentId: string) {
    return (await this.getPayment(providerPaymentId)).status;
  }

  verifyWebhookSignature(payload: string, signature: string, requestId: string) {
    const secret = requiredEnv("MERCADOPAGO_WEBHOOK_SECRET");
    const params = Object.fromEntries(signature.split(",").map((item) => item.trim().split("=", 2) as [string, string]));
    const ts = params["ts"];
    const v1 = params["v1"];
    if (!ts || !v1) return false;

    let dataId = "";
    try {
      const parsed = JSON.parse(payload);
      dataId = String(parsed?.data?.id ?? parsed?.id ?? "");
    } catch {
      return false;
    }

    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const digest = createHmac("sha256", secret).update(manifest).digest("hex");
    if (digest.length !== v1.length) return false;
    return timingSafeEqual(Buffer.from(digest), Buffer.from(v1));
  }

  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentRecord | null> {
    if (typeof payload !== "object" || payload === null) {
      throw new Error("Mercado Pago webhook requires rawBody, signature and requestId");
    }
    const envelope = payload as { rawBody?: string; signature?: string; requestId?: string };
    const rawBody = envelope.rawBody;
    const webhookSignature = envelope.signature ?? signature;
    if (!rawBody || !webhookSignature || !envelope.requestId || !this.verifyWebhookSignature(rawBody, webhookSignature, envelope.requestId)) {
      throw new Error("Invalid Mercado Pago webhook signature");
    }

    const event: any = JSON.parse(rawBody);
    const providerPaymentId = event?.data?.id;
    if (!providerPaymentId) return null;
    return this.getPayment(String(providerPaymentId));
  }
}
