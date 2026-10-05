import { reconcileAttribution } from "./attribution.ts";
import { redactSensitive } from "./security.ts";

type JsonRecord = Record<string, unknown>;

const encoder = new TextEncoder();

function responseJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function parseSignatureHeader(value: string | null): Record<string, string> | null {
  if (!value) return null;
  const result: Record<string, string> = {};
  for (const entry of value.split(",")) {
    const [key, ...parts] = entry.trim().split("=");
    const part = parts.join("=");
    if (!key || !part || result[key]) return null;
    result[key] = part;
  }
  return result;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyStripe(rawBody: string, header: string | null, secret: string): Promise<boolean> {
  const parts = parseSignatureHeader(header);
  if (!parts || !secret) return false;
  const timestamp = parts.t;
  const received = parts.v1;
  if (!timestamp || !received || !/^\d+$/.test(timestamp) || !/^[a-f0-9]+$/i.test(received)) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(received));
}

async function verifyMercadoPago(
  body: JsonRecord,
  signature: string | null,
  requestId: string | null,
  secret: string,
): Promise<boolean> {
  const parts = parseSignatureHeader(signature);
  if (!parts || !requestId || !secret) return false;
  const timestamp = parts.ts;
  const received = parts.v1;
  const data = body.data as JsonRecord | undefined;
  const dataId = String(data?.id ?? "").toLowerCase();
  if (!timestamp || !received || !dataId || !/^\d+$/.test(timestamp) || !/^[a-f0-9]+$/i.test(received)) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = await hmacHex(secret, `id:${dataId};request-id:${requestId};ts:${timestamp};`);
  return timingSafeEqual(encoder.encode(expected), encoder.encode(received));
}


function stripeObject(payload: JsonRecord): JsonRecord {
  return ((payload.data as JsonRecord | undefined)?.object as JsonRecord | undefined) ?? {};
}

function orderIdFor(provider: string, payload: JsonRecord): string | null {
  if (provider === "stripe") {
    const metadata = stripeObject(payload).metadata as JsonRecord | undefined;
    return String(metadata?.order_id ?? "") || null;
  }
  const metadata = payload.metadata as JsonRecord | undefined;
  const direct = String(metadata?.order_id ?? "");
  if (direct) return direct;
  const externalReference = String(payload.external_reference ?? "");
  const match = /^payment:([^:]+):/.exec(externalReference);
  return match?.[1] ?? null;
}

async function fetchMercadoPagoPayment(paymentId: string): Promise<JsonRecord> {
  const token = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN") ?? "";
  if (!token) throw new Error("mercadopago_access_token_missing_for_reconciliation");
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || typeof payload !== "object" || payload === null) {
    throw new Error(`mercadopago_payment_lookup_failed:${response.status}`);
  }
  return payload as JsonRecord;
}

function providerAmountCents(provider: string, payload: JsonRecord): number | null {
  if (provider === "stripe") {
    const object = stripeObject(payload);
    const eventType = String(payload.type ?? "");
    const raw = (eventType === "checkout.session.completed" || eventType === "checkout.session.async_payment_succeeded")
      ? object.amount_total
      : eventType === "charge.refunded"
        ? object.amount
        : object.amount_received ?? object.amount;
    const amount = Number(raw);
    return Number.isFinite(amount) ? Math.trunc(amount) : null;
  }
  const snapshot = payload.provider_payment as JsonRecord | undefined;
  const amount = Number(snapshot?.transaction_amount);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

function providerCurrency(provider: string, payload: JsonRecord): string | null {
  if (provider === "stripe") {
    const object = stripeObject(payload);
    const currency = String(object.currency ?? "").toUpperCase();
    return currency || null;
  }
  const snapshot = payload.provider_payment as JsonRecord | undefined;
  const currency = String(snapshot?.currency_id ?? "").toUpperCase();
  return currency || null;
}

function providerPaymentMatchesOrder(provider: string, payload: JsonRecord, order: JsonRecord): boolean {
  const amount = providerAmountCents(provider, payload);
  const currency = providerCurrency(provider, payload);
  if (amount === null || amount !== Number(order.amount_cents)) return false;
  if (!currency || currency !== String(order.currency ?? "").toUpperCase()) return false;
  const storedProviderId = String(order.provider_payment_id ?? "");
  const eventType = String(payload.type ?? "");
  if (provider === "mercado_pago" || (provider === "stripe" && eventType === "charge.refunded")) return true;
  if (provider === "stripe" && (eventType === "checkout.session.completed" || eventType === "checkout.session.async_payment_succeeded")) {
    const sessionId = String(stripeObject(payload).id ?? "");
    const paymentIntentId = String(stripeObject(payload).payment_intent ?? "");
    return !storedProviderId || storedProviderId === sessionId || storedProviderId === paymentIntentId;
  }
  const paymentId = paymentIdFor(provider, payload, "");
  return !storedProviderId || storedProviderId === paymentId;
}

function paymentIdFor(provider: string, payload: JsonRecord, eventId: string): string {
  if (provider === "stripe") {
    const object = stripeObject(payload);
    if (String(payload.type ?? "") === "charge.refunded") {
      return String(object.payment_intent ?? object.id ?? eventId);
    }
    if (String(payload.type ?? "") === "checkout.session.completed" || String(payload.type ?? "") === "checkout.session.async_payment_succeeded") return String(object.payment_intent ?? object.id ?? eventId);
    return String(object.id ?? eventId);
  }
  return String((payload.data as JsonRecord | undefined)?.id ?? eventId);
}

function paymentIsPaid(provider: string, payload: JsonRecord): boolean {
  if (provider === "stripe") {
    const object = stripeObject(payload);
    if (String(payload.type ?? "") === "checkout.session.completed" || String(payload.type ?? "") === "checkout.session.async_payment_succeeded") {
      return String(object.payment_status ?? "") === "paid";
    }
    return String(object.status ?? "") === "succeeded";
  }
  const status = String(payload.status ?? "").toLowerCase();
  return status === "approved" || status === "paid";
}

function paymentIsRefunded(provider: string, payload: JsonRecord): boolean {
  if (provider === "stripe") return String(payload.type ?? "") === "charge.refunded";
  const status = String(payload.status ?? "").toLowerCase();
  return status === "refunded";
}

function paymentIsCancelled(provider: string, payload: JsonRecord): boolean {
  if (provider === "stripe") {
    const type = String(payload.type ?? "");
    return type === "payment_intent.canceled" || type === "checkout.session.expired";
  }
  const status = String(payload.status ?? "").toLowerCase();
  return status === "cancelled" || status === "canceled";
}

async function supabaseRequest(path: string, init: RequestInit = {}): Promise<unknown> {
  const baseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!baseUrl || !serviceKey) throw new Error("supabase_runtime_not_configured");

  const headers = new Headers(init.headers);
  headers.set("apikey", serviceKey);
  headers.set("authorization", `Bearer ${serviceKey}`);
  headers.set("content-type", "application/json");

  const result = await fetch(`${baseUrl}/rest/v1/${path}`, { ...init, headers });
  const text = await result.text();
  if (!result.ok) throw new Error(`supabase_${result.status}:${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}


async function affiliateRefundWindowDays(projectId: string, productId: string | null): Promise<number | null> {
  if (productId) {
    const rows = await supabaseRequest(`products?id=eq.${encodeURIComponent(productId)}&select=affiliate_refund_window_days`);
    if (Array.isArray(rows) && rows.length === 1) {
      const days = Number((rows[0] as JsonRecord).affiliate_refund_window_days);
      if (Number.isInteger(days) && days >= 0) return days;
    }
  }
  const settings = await supabaseRequest(`commerce_settings?project_id=eq.${encodeURIComponent(projectId)}&select=affiliate_refund_window_days`);
  if (Array.isArray(settings) && settings.length === 1) {
    const days = Number((settings[0] as JsonRecord).affiliate_refund_window_days);
    if (Number.isInteger(days) && days >= 0) return days;
  }
  return null;
}

async function processPayment(
  provider: string,
  eventId: string,
  payload: JsonRecord,
  receivedAt: string,
): Promise<JsonRecord> {
  const inserted = await supabaseRequest("payment_webhook_events", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({
      provider,
      provider_event_id: eventId,
      status: "received",
      received_at: receivedAt,
      payload: redactSensitive(payload),
    }),
  });

  if (!Array.isArray(inserted) || inserted.length === 0) {
    const existing = await supabaseRequest(
      `payment_webhook_events?provider=eq.${encodeURIComponent(provider)}&provider_event_id=eq.${encodeURIComponent(eventId)}&select=status`,
    );
    const status = Array.isArray(existing) && existing.length === 1
      ? String((existing[0] as JsonRecord).status ?? "")
      : "";
    if (status === "processed") {
      return { duplicate: true, orderUpdated: false, purchaseRecorded: false, attribution: null };
    }
  }

  let effectivePayload = payload;
  if (provider === "mercado_pago") {
    const paymentId = String((payload.data as JsonRecord | undefined)?.id ?? "");
    if (!paymentId) throw new Error("mercadopago_payment_id_missing");
    const providerPayment = await fetchMercadoPagoPayment(paymentId);
    effectivePayload = {
      ...payload,
      status: providerPayment.status,
      metadata: providerPayment.metadata ?? {},
      external_reference: providerPayment.external_reference ?? "",
      provider_payment: providerPayment,
    };
  }

  const orderId = orderIdFor(provider, effectivePayload);
  const paymentId = paymentIdFor(provider, effectivePayload, eventId);
  const paid = paymentIsPaid(provider, effectivePayload);
  const refunded = paymentIsRefunded(provider, effectivePayload);
  const cancelled = paymentIsCancelled(provider, effectivePayload);
  let orderUpdated = false;
  let purchaseRecorded = false;
  let attribution: unknown = null;

  if (orderId && (paid || refunded || cancelled)) {
    const rows = await supabaseRequest(
      `orders?id=eq.${encodeURIComponent(orderId)}&select=id,project_id,product_id,offer_id,customer_id,sku_id,quantity,amount_cents,currency,provider_payment_id,visitor_id,session_id,click_id,conversion_id,utm_source,utm_medium,utm_campaign,utm_term,utm_content,status,payment_status,paid_at`,
    );

    if (Array.isArray(rows) && rows.length === 1) {
      const order = rows[0] as JsonRecord;
      if (!providerPaymentMatchesOrder(provider, effectivePayload, order)) {
        await supabaseRequest(
          `payment_webhook_events?provider=eq.${encodeURIComponent(provider)}&provider_event_id=eq.${encodeURIComponent(eventId)}`,
          { method: "PATCH", body: JSON.stringify({ status: "rejected", processed_at: receivedAt }) },
        );
        return { duplicate: false, orderUpdated: false, purchaseRecorded: false, attribution: null, rejected: "provider_order_mismatch" };
      }

      const nextStatus = refunded ? "refunded" : cancelled ? "cancelled" : "paid";
      const nextPaymentStatus = refunded ? "refunded" : cancelled ? "cancelled" : "paid";
      const orderPatch: JsonRecord = {
        status: nextStatus,
        payment_status: nextPaymentStatus,
        payment_provider: provider,
        provider_payment_id: paymentId,
        payment_metadata: {
          event_id: eventId,
          source: "verified_webhook",
          refunded,
          cancelled,
          product_id: order.product_id ?? null,
          offer_id: order.offer_id ?? null,
        },
      };
      if (paid) orderPatch.paid_at = receivedAt;
      else if (order.paid_at) orderPatch.paid_at = order.paid_at;

      await supabaseRequest(`orders?id=eq.${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        body: JSON.stringify(orderPatch),
      });
      const checkoutStatus = refunded ? "cancelled" : cancelled ? "cancelled" : paid ? "paid" : "payment_pending";
      await supabaseRequest(`checkout_sessions?order_id=eq.${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: checkoutStatus, updated_at: receivedAt }),
      });
      orderUpdated = true;

      if (paid && order.sku_id) {
        const stockResult = await supabaseRequest("rpc/commerce_commit_order_stock", {
          method: "POST",
          body: JSON.stringify({ _order: order.id }),
        });
        if (String(stockResult ?? "") === "insufficient_stock") {
          await supabaseRequest(
            `orders?id=eq.${encodeURIComponent(String(order.id))}`,
            { method: "PATCH", body: JSON.stringify({ fulfillment_status: "stock_conflict" }) },
          );
        }
      }

      const commonEvent = {
        project_id: order.project_id,
        visitor_id: order.visitor_id ?? null,
        session_id: order.session_id ?? null,
        source: order.utm_source ?? null,
        click_id: order.click_id ?? null,
        conversion_id: order.conversion_id ?? null,
        utm_source: order.utm_source ?? null,
        utm_medium: order.utm_medium ?? null,
        utm_campaign: order.utm_campaign ?? null,
        utm_term: order.utm_term ?? null,
        utm_content: order.utm_content ?? null,
        value_cents: order.amount_cents,
        currency: order.currency,
        properties: {
          order_id: order.id,
          product_id: order.product_id ?? null,
          offer_id: order.offer_id ?? null,
          payment_provider: provider,
          payment_id: paymentId,
          click_id: order.click_id ?? null,
          conversion_id: order.conversion_id ?? null,
        },
        data_kind: "OBSERVED",
      };

      if (paid && !refunded && !cancelled) {
        const metadata = provider === "stripe"
          ? ((stripeObject(payload).metadata as JsonRecord | undefined) ?? {})
          : ((payload.metadata as JsonRecord | undefined) ?? {});
        const billingInterval = String(metadata.billing_interval ?? "one_time");
        let subscriptionId: string | null = null;
        if (billingInterval !== "one_time" && order.customer_id) {
          const stripeObjectData = stripeObject(payload);
          const providerSubscriptionId = provider === "stripe"
            ? String(stripeObjectData.subscription ?? "")
            : "";
          if (providerSubscriptionId) {
            const subscriptions = await supabaseRequest(
              `customer_subscriptions?project_id=eq.${encodeURIComponent(String(order.project_id))}&provider=eq.${encodeURIComponent(provider)}&provider_subscription_id=eq.${encodeURIComponent(providerSubscriptionId)}&select=id&limit=1`,
            );
            if (Array.isArray(subscriptions) && subscriptions.length > 0) {
              subscriptionId = String((subscriptions[0] as JsonRecord).id);
            } else {
              const createdSubscription = await supabaseRequest("customer_subscriptions", {
                method: "POST",
                headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
                body: JSON.stringify({
                  project_id: order.project_id,
                  customer_id: order.customer_id,
                  offer_id: order.offer_id ?? null,
                  provider,
                  provider_subscription_id: providerSubscriptionId,
                  status: "active",
                  currency: order.currency,
                  amount_cents: order.amount_cents,
                  interval: billingInterval,
                  interval_count: 1,
                  current_period_start: receivedAt,
                  metadata: { order_id: order.id, source: "verified_webhook" },
                }),
              });
              if (Array.isArray(createdSubscription) && createdSubscription.length > 0) {
                subscriptionId = String((createdSubscription[0] as JsonRecord).id);
              }
            }
          }
        }

        // Fulfill the commercial side effects only after a verified provider webhook.
        // Webhook retries are idempotent: membership/affiliate/cart updates are guarded by provider/order identity.
        if (order.product_id) {
          const existingMembership = await supabaseRequest(
            `customer_memberships?order_id=eq.${encodeURIComponent(String(order.id))}&select=id&limit=1`,
          );
          if (!Array.isArray(existingMembership) || existingMembership.length === 0) {
            const customerId = order.customer_id ? String(order.customer_id) : null;
            if (customerId) {
              await supabaseRequest("customer_memberships", {
                method: "POST",
                headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
                body: JSON.stringify({
                  project_id: order.project_id,
                  customer_id: customerId,
                  product_id: order.product_id,
                  order_id: order.id,
                  subscription_id: subscriptionId,
                  status: "active",
                  access_starts_at: receivedAt,
                }),
              });
            }
          }
        }

        const checkoutSessions = await supabaseRequest(
          `checkout_sessions?order_id=eq.${encodeURIComponent(String(order.id))}&select=affiliate_code&limit=1`,
        );
        const affiliateCode = Array.isArray(checkoutSessions) && checkoutSessions.length === 1
          ? (typeof (checkoutSessions[0] as JsonRecord).affiliate_code === "string" ? String((checkoutSessions[0] as JsonRecord).affiliate_code) : null)
          : null;
        if (affiliateCode) {
          const affiliates = await supabaseRequest(
            `affiliate_partners?project_id=eq.${encodeURIComponent(String(order.project_id))}&code=eq.${encodeURIComponent(affiliateCode)}&status=eq.active&select=id,commission_type,commission_value&limit=1`,
          );
          if (Array.isArray(affiliates) && affiliates.length === 1) {
            const affiliate = affiliates[0] as JsonRecord;
            const existingConversion = await supabaseRequest(
              `affiliate_conversions?order_id=eq.${encodeURIComponent(String(order.id))}&affiliate_id=eq.${encodeURIComponent(String(affiliate.id))}&select=id&limit=1`,
            );
            if (!Array.isArray(existingConversion) || existingConversion.length === 0) {
              const type = String(affiliate.commission_type ?? "percentage");
              const value = Number(affiliate.commission_value ?? 0);
              const commissionCents = type === "fixed"
                ? Math.min(Number(order.amount_cents), Math.max(0, Math.trunc(value)))
                : Math.min(Number(order.amount_cents), Math.max(0, Math.floor(Number(order.amount_cents) * value / 100)));
              const refundWindowDays = await affiliateRefundWindowDays(String(order.project_id), order.product_id ? String(order.product_id) : null);
              await supabaseRequest("affiliate_conversions", {
                method: "POST",
                headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
                body: JSON.stringify({
                  project_id: order.project_id,
                  affiliate_id: affiliate.id,
                  order_id: order.id,
                  commission_cents: commissionCents,
                  currency: order.currency,
                  status: "pending",
                  eligible_at: refundWindowDays === null ? null : new Date(new Date(receivedAt).getTime() + refundWindowDays * 86400000).toISOString(),
                }),
              });
            }
          }
        }

        const carts = await supabaseRequest(
          `abandoned_carts?project_id=eq.${encodeURIComponent(String(order.project_id))}&status=eq.open&offer_id=eq.${encodeURIComponent(String(order.offer_id ?? ""))}&select=id&limit=100`,
        );
        if (Array.isArray(carts)) {
          for (const cart of carts as JsonRecord[]) {
            await supabaseRequest(`abandoned_carts?id=eq.${encodeURIComponent(String(cart.id))}`, {
              method: "PATCH",
              body: JSON.stringify({ status: "recovered", recovered_order_id: order.id, updated_at: receivedAt }),
            });
          }
        }

        await supabaseRequest("tracking_events", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
          body: JSON.stringify({
            ...commonEvent,
            event_name: "purchase",
            event_id: `purchase:${provider}:${paymentId}`,
          }),
        });
        purchaseRecorded = true;
        attribution = await reconcileAttribution(
          Deno.env.get("SUPABASE_URL") ?? "",
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
          {
            id: String(order.id),
            project_id: String(order.project_id),
            amount_cents: Number(order.amount_cents),
            currency: String(order.currency),
            visitor_id: order.visitor_id ? String(order.visitor_id) : null,
            session_id: order.session_id ? String(order.session_id) : null,
          },
        );
      }

      if (refunded || cancelled) {
        if (order.sku_id) {
          await supabaseRequest("rpc/commerce_release_order_stock", { method: "POST", body: JSON.stringify({ _order: order.id }) }).catch(() => null);
        }
        if (order.product_id && order.customer_id) {
          await supabaseRequest(
            `customer_memberships?order_id=eq.${encodeURIComponent(String(order.id))}&status=eq.active`,
            { method: "PATCH", body: JSON.stringify({ status: "revoked", revoked_reason: refunded ? "verified_refund" : "verified_cancel" }) },
          );
        }
        await supabaseRequest(
          `affiliate_conversions?order_id=eq.${encodeURIComponent(String(order.id))}&status=in.(pending,approved)`,
          { method: "PATCH", body: JSON.stringify({ status: "reversed", reversed_reason: refunded ? "verified_refund" : "verified_cancel" }) },
        );
      }

      if (refunded) {
        await supabaseRequest("tracking_events", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
          body: JSON.stringify({
            ...commonEvent,
            event_name: "refund",
            event_id: `refund:${provider}:${paymentId}`,
          }),
        });
      }

      if (cancelled) {
        await supabaseRequest("tracking_events", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
          body: JSON.stringify({
            ...commonEvent,
            event_name: "payment_cancelled",
            event_id: `cancel:${provider}:${paymentId}`,
          }),
        });
      }
    }
  }

  await supabaseRequest(
    `payment_webhook_events?provider=eq.${encodeURIComponent(provider)}&provider_event_id=eq.${encodeURIComponent(eventId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status: orderUpdated ? "processed" : "received",
        processed_at: orderUpdated ? receivedAt : null,
      }),
    },
  );

  return { duplicate: false, orderUpdated, purchaseRecorded, attribution };
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return responseJson({ error: "method_not_allowed" }, 405);

  const provider = new URL(request.url).searchParams.get("provider");
  if (provider !== "stripe" && provider !== "mercado_pago") {
    return responseJson({ error: "unsupported_provider" }, 400);
  }

  const rawBody = await request.text();
  if (!rawBody) return responseJson({ error: "empty_body" }, 400);

  try {
    const payload = JSON.parse(rawBody) as JsonRecord;
    const signature = request.headers.get(provider === "stripe" ? "stripe-signature" : "x-signature");
    const verified = provider === "stripe"
      ? await verifyStripe(rawBody, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "")
      : await verifyMercadoPago(
          payload,
          signature,
          request.headers.get("x-request-id"),
          Deno.env.get("MERCADOPAGO_WEBHOOK_SECRET")
            ?? Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET")
            ?? "",
        );

    if (!verified) return responseJson({ error: "invalid_signature" }, 401);

    const eventId = provider === "stripe"
      ? String(payload.id ?? "")
      : `${provider}:${String((payload.data as JsonRecord | undefined)?.id ?? "")}`;
    if (!eventId || eventId.endsWith(":")) return responseJson({ error: "missing_event_id" }, 400);

    const receivedAt = new Date().toISOString();
    const reconciliation = await processPayment(provider, eventId, payload, receivedAt);
    return responseJson({ ok: true, verified: true, provider, eventId, receivedAt, reconciliation });
  } catch (error) {
    return responseJson({
      error: error instanceof Error ? error.message : "webhook_processing_failed",
    }, 500);
  }
});
