/**
 * Pure reader for Stripe webhook events (no I/O). Decides what a verified event
 * means for an order. Anything unexpected is "ignore" — never a guessed payment.
 */
type Json = Record<string, unknown>;
const isRec = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type StripeOrderAction =
  | { kind: "paid"; orderId: string; projectId: string; amountCents: number; currency: string; paymentIntentId: string | null; checkoutSessionId: string | null }
  | { kind: "failed"; orderId: string; projectId: string; paymentIntentId: string | null }
  | { kind: "refunded"; paymentIntentId: string; fullRefund: boolean; refundedCents: number }
  | { kind: "ignore"; reason: string };

export const STRIPE_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
] as const;

function orderRef(metadata: unknown) {
  if (!isRec(metadata)) return null;
  const orderId = str(metadata.order_id);
  const projectId = str(metadata.project_id);
  if (!orderId || !projectId || !UUID.test(orderId) || !UUID.test(projectId)) return null;
  return { orderId, projectId };
}

export function readStripeEvent(event: unknown): StripeOrderAction {
  if (!isRec(event) || !isRec(event.data) || !isRec(event.data.object)) return { kind: "ignore", reason: "malformed_event" };
  const type = str(event.type) ?? "";
  const obj = event.data.object;

  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
    if (obj.payment_status !== "paid") return { kind: "ignore", reason: "session_not_paid_yet" };
    const ref = orderRef(obj.metadata);
    if (!ref) return { kind: "ignore", reason: "missing_order_reference" };
    const amount = obj.amount_total;
    const currency = str(obj.currency);
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0 || !currency) return { kind: "ignore", reason: "missing_amount" };
    return { kind: "paid", ...ref, amountCents: amount, currency: currency.toUpperCase(), paymentIntentId: str(obj.payment_intent), checkoutSessionId: str(obj.id) };
  }

  if (type === "payment_intent.payment_failed") {
    const ref = orderRef(obj.metadata);
    if (!ref) return { kind: "ignore", reason: "missing_order_reference" };
    return { kind: "failed", ...ref, paymentIntentId: str(obj.id) };
  }

  if (type === "charge.refunded") {
    const pi = str(obj.payment_intent);
    if (!pi) return { kind: "ignore", reason: "missing_payment_intent" };
    const amount = typeof obj.amount === "number" ? obj.amount : 0;
    const refunded = typeof obj.amount_refunded === "number" ? obj.amount_refunded : 0;
    return { kind: "refunded", paymentIntentId: pi, fullRefund: obj.refunded === true || (amount > 0 && refunded >= amount), refundedCents: refunded };
  }

  return { kind: "ignore", reason: `unhandled_type:${type || "unknown"}` };
}

/** A payment only confirms an order when amount and currency match exactly what the order charged. */
export function paymentMatchesOrder(action: { amountCents: number; currency: string }, order: { amount_cents: number; currency: string }) {
  return action.amountCents === order.amount_cents && action.currency.toUpperCase() === String(order.currency ?? "").toUpperCase();
}

/** Safe summary stored instead of the raw event (no emails, addresses or card data). */
export function redactStripeEvent(event: unknown) {
  if (!isRec(event)) return {};
  const obj = isRec(event.data) && isRec(event.data.object) ? event.data.object : {};
  const meta = isRec(obj.metadata) ? obj.metadata : {};
  return {
    type: str(event.type), livemode: event.livemode === true, object_id: str(obj.id),
    order_id: str(meta.order_id), project_id: str(meta.project_id),
    amount: typeof obj.amount_total === "number" ? obj.amount_total : typeof obj.amount === "number" ? obj.amount : null,
    currency: str(obj.currency), payment_status: str(obj.payment_status) ?? str(obj.status),
  };
}
