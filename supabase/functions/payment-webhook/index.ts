const encoder = new TextEncoder();

type JsonRecord = Record<string, unknown>;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function parseSignatureHeader(value: string | null) {
  if (!value) return null;
  const entries = value.split(",").map((item) => item.trim().split("=", 2));
  const result: Record<string, string> = {};
  for (const [key, part] of entries) {
    if (!key || !part || result[key]) return null;
    result[key] = part;
  }
  return result;
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyStripe(rawBody: string, signature: string | null, secret: string) {
  if (!signature || !secret) return false;
  const parts = parseSignatureHeader(signature);
  if (!parts) return false;
  const timestamp = parts.t;
  const received = parts.v1;
  if (!timestamp || !received || !/^\d+$/.test(timestamp) || !/^[a-f0-9]+$/i.test(received)) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(received));
}

async function verifyMercadoPago(body: JsonRecord, signature: string | null, requestId: string | null, secret: string) {
  if (!signature || !requestId || !secret) return false;
  const parts = parseSignatureHeader(signature);
  if (!parts) return false;
  const ts = parts.ts;
  const v1 = parts.v1;
  const dataId = String((body.data as JsonRecord | undefined)?.id ?? "").toLowerCase();
  if (!ts || !v1 || !dataId || !/^\d+$/.test(ts) || !/^[a-f0-9]+$/i.test(v1)) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = await hmacHex(secret, `id:${dataId};request-id:${requestId};ts:${ts};`);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(v1));
}

function getStripeObject(payload: JsonRecord): JsonRecord {
  return ((payload.data as JsonRecord | undefined)?.object as JsonRecord | undefined) ?? {};
}

function getOrderId(provider: string, payload: JsonRecord): string | null {
  if (provider === "stripe") return String((getStripeObject(payload).metadata as JsonRecord | undefined)?.order_id ?? "") || null;
  return String((payload.metadata as JsonRecord | undefined)?.order_id ?? "") || null;
}

function getPaymentId(provider: string, payload: JsonRecord, eventId: string): string {
  if (provider === "stripe") return String(getStripeObject(payload).id ?? eventId);
  return String((payload.data as JsonRecord | undefined)?.id ?? eventId);
}

function isPaid(provider: string, payload: JsonRecord): boolean {
  if (provider === "stripe") {
    const object = getStripeObject(payload);
    return String(object.status ?? "") === "succeeded" || String(payload.type ?? "") === "checkout.session.completed";
  }
  const status = String(payload.status ?? "").toLowerCase();
  return status === "approved" || status === "paid";
}

function isRefunded(provider: string, payload: JsonRecord): boolean {
  if (provider === "stripe") return String(payload.type ?? "").startsWith("charge.refunded") || String(payload.type ?? "") === "charge.refunded";
  const status = String(payload.status ?? "").toLowerCase();
  return status === "refunded" || status === "cancelled" || status === "canceled";
}

async function supabaseRequest(path: string, init: RequestInit = {}) {
  const baseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!baseUrl || !serviceKey) throw new Error("supabase_runtime_not_configured");
  const headers = new Headers(init.headers);
  headers.set("apikey", serviceKey);
  headers.set("authorization", `Bearer ${serviceKey}`);
  headers.set("content-type", "application/json");
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, { ...init, headers });
  const text = await response.text();
  if (!response.ok) throw new Error(`supabase_${response.status}:${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function reconcilePayment(provider: string, eventId: string, payload: JsonRecord, receivedAt: string) {
  const inserted = await supabaseRequest("payment_webhook_events", {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ provider, provider_event_id: eventId, status: "received", received_at: receivedAt, payload }),
  });
  if (!Array.isArray(inserted) || inserted.length === 0) {
    return { duplicate: true, orderUpdated: false, purchaseRecorded: false };
  }

  const orderId = getOrderId(provider, payload);
  const paymentId = getPaymentId(provider, payload, eventId);
  const paid = isPaid(provider, payload);
  const refunded = isRefunded(provider, payload);
  let orderUpdated = false;
  let purchaseRecorded = false;

  if (orderId && (paid || refunded)) {
    const updated = await supabaseRequest(
      `orders?id=eq.${encodeURIComponent(orderId)}&select=id,project_id,amount_cents,currency,visitor_id,session_id,utm_source,utm_medium,utm_campaign,utm_term,utm_content,status,payment_status`,
      { method: "GET" },
    );
    if (Array.isArray(updated) && updated.length === 1) {
      const order = updated[0] as JsonRecord;
      const nextStatus = refunded ? "refunded" : "paid";
      const nextPaymentStatus = refunded ? "refunded" : "paid";
      await supabaseRequest(`orders?id=eq.${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({
          status: nextStatus,
          payment_status: nextPaymentStatus,
          payment_provider: provider,
          provider_payment_id: paymentId,
          paid_at: paid ? receivedAt : null,
          payment_metadata: { event_id: eventId, source: "verified_webhook", refunded },
        }),
      });
      orderUpdated = true;

      if (paid && !refunded) {
        const eventKey = `purchase:${provider}:${paymentId}`;
        await supabaseRequest("tracking_events", {
          method: "POST",
          headers: { prefer: "return=minimal", resolution: "ignore-duplicates" },
          body: JSON.stringify({
            project_id: order.project_id,
            event_name: "purchase",
            event_id: eventKey,
            visitor_id: order.visitor_id ?? null,
            session_id: order.session_id ?? null,
            source: order.utm_source ?? null,
            click_id: null,
            conversion_id: null,
            utm_source: order.utm_source ?? null,
            utm_medium: order.utm_medium ?? null,
            utm_campaign: order.utm_campaign ?? null,
            utm_term: order.utm_term ?? null,
            utm_content: order.utm_content ?? null,
            value_cents: order.amount_cents,
            currency: order.currency,
            properties: { order_id: order.id, payment_provider: provider, payment_id: paymentId, currency: order.currency },
            data_kind: "OBSERVED",
          }),
        });
        purchaseRecorded = true;
      }

      if (refunded) {
        const refundKey = `refund:${provider}:${paymentId}`;
        await supabaseRequest("tracking_events", {
          method: "POST",
          headers: { prefer: "return=minimal", resolution: "ignore-duplicates" },
          body: JSON.stringify({
            project_id: order.project_id,
            event_name: "refund",
            event_id: refundKey,
            visitor_id: order.visitor_id ?? null,
            session_id: order.session_id ?? null,
            source: order.utm_source ?? null,
            click_id: null,
            conversion_id: null,
            utm_source: order.utm_source ?? null,
            utm_medium: order.utm_medium ?? null,
            utm_campaign: order.utm_campaign ?? null,
            utm_term: order.utm_term ?? null,
            utm_content: order.utm_content ?? null,
            value_cents: order.amount_cents,
            currency: order.currency,
            properties: { order_id: order.id, payment_provider: provider, payment_id: paymentId, currency: order.currency },
            data_kind: "OBSERVED",
          }),
        });
      }
    }
  }

  await supabaseRequest(`payment_webhook_events?provider=eq.${encodeURIComponent(provider)}&provider_event_id=eq.${encodeURIComponent(eventId)}`, {
    method: "PATCH",
    headers: { prefer: "return=minimal" },
    body: JSON.stringify({ status: orderUpdated ? "processed" : "received", processed_at: orderUpdated ? receivedAt : null }),
  });
  return { duplicate: false, orderUpdated, purchaseRecorded };
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const url = new URL(request.url);
  const provider = url.searchParams.get("provider");
  if (provider !== "stripe" && provider !== "mercado_pago") return json({ error: "unsupported_provider" }, 400);
  const rawBody = await request.text();
  if (!rawBody) return json({ error: "empty_body" }, 400);
  try {
    const payload = JSON.parse(rawBody) as JsonRecord;
    const signature = request.headers.get(provider === "stripe" ? "stripe-signature" : "x-signature");
    const verified = provider === "stripe"
      ? await verifyStripe(rawBody, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "")
      : await verifyMercadoPago(payload, signature, request.headers.get("x-request-id"), Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET") ?? "");
    if (!verified) return json({ error: "invalid_signature" }, 401);
    const eventId = provider === "stripe" ? String(payload.id ?? "") : `${provider}:${String((payload.data as JsonRecord | undefined)?.id ?? "")}`;
    if (!eventId) return json({ error: "missing_event_id" }, 400);
    const receivedAt = new Date().toISOString();
    const reconciliation = await reconcilePayment(provider, eventId, payload, receivedAt);
    return json({ ok: true, verified: true, provider, eventId, receivedAt, reconciliation });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "webhook_processing_failed" }, 500);
  }
});
