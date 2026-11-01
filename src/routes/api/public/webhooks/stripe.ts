import { createFileRoute } from "@tanstack/react-router";
import { paymentMatchesOrder, readStripeEvent, redactStripeEvent } from "@/services/stripe-webhook-events";

/**
 * Stripe → NINJA sale notices. Public URL, so every request is verified with the
 * Stripe signature over the raw body before anything is read or written.
 * Orders only become "paid" when amount and currency match the order exactly.
 */
async function handle(request: Request): Promise<Response> {
  if (!process.env.STRIPE_WEBHOOK_SECRET) return Response.json({ error: "stripe_webhook_not_configured" }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "signature_required" }, { status: 400 });
  const raw = await request.text();
  if (raw.length > 512_000) return Response.json({ error: "payload_too_large" }, { status: 413 });

  const { StripePaymentAdapter } = await import("@/services/stripe-payment-adapter.server");
  if (!new StripePaymentAdapter().verifyWebhookSignature(raw, signature)) return Response.json({ error: "invalid_signature" }, { status: 400 });

  let event: Record<string, unknown>;
  try { event = JSON.parse(raw) as Record<string, unknown>; } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const eventId = typeof event.id === "string" ? event.id : "";
  if (!eventId) return Response.json({ error: "event_id_required" }, { status: 400 });

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: logged, error: logError } = await supabaseAdmin.from("payment_webhook_events")
    .insert({ provider: "stripe", provider_event_id: eventId, status: "received", payload: redactStripeEvent(event) })
    .select("id").single();
  if (logError) {
    if (/duplicate|unique/i.test(logError.message)) return Response.json({ ok: true, deduplicated: true });
    console.error("[stripe-webhook] log failed", logError.message);
    return Response.json({ error: "persist_failed" }, { status: 500 });
  }
  const finish = (status: string) => supabaseAdmin.from("payment_webhook_events").update({ status, processed_at: new Date().toISOString() }).eq("id", logged.id);
  const audit = (projectId: string, orderId: string, action: string, meta: Record<string, unknown>) =>
    supabaseAdmin.from("commerce_audit_events").insert({ project_id: projectId, entity: "order", entity_id: orderId, action, origin: "stripe_webhook", safe_metadata: { event_id: eventId, ...meta } as never });

  const action = readStripeEvent(event);
  try {
    if (action.kind === "ignore") { await finish(`ignored:${action.reason}`.slice(0, 80)); return Response.json({ ok: true, ignored: action.reason }); }

    if (action.kind === "paid") {
      const { data: order } = await supabaseAdmin.from("orders").select("id, project_id, status, amount_cents, currency, customer_id, product_id, payment_metadata")
        .eq("id", action.orderId).eq("project_id", action.projectId).maybeSingle();
      if (!order) { await finish("order_not_found"); return Response.json({ ok: true, ignored: "order_not_found" }); }
      if (order.status === "paid") { await finish("already_paid"); return Response.json({ ok: true, alreadyPaid: true }); }
      if (!paymentMatchesOrder(action, order)) {
        await audit(order.project_id, order.id, "payment.amount_mismatch", { paid: action.amountCents, paid_currency: action.currency, expected: order.amount_cents, expected_currency: order.currency });
        await finish("amount_mismatch");
        return Response.json({ ok: true, ignored: "amount_mismatch" });
      }
      const now = new Date().toISOString();
      const prev = (order.payment_metadata && typeof order.payment_metadata === "object" && !Array.isArray(order.payment_metadata)) ? order.payment_metadata : {};
      const { error } = await supabaseAdmin.from("orders").update({
        status: "paid", payment_status: "paid", paid_at: now, checkout_completed_at: now, payment_provider: "stripe",
        payment_metadata: { ...prev, payment_intent_id: action.paymentIntentId, checkout_session_id: action.checkoutSessionId, livemode: event.livemode === true } as never,
      }).eq("id", order.id).eq("project_id", order.project_id).neq("status", "paid");
      if (error) throw error;
      if (order.customer_id && order.product_id) {
        await supabaseAdmin.from("customer_memberships").upsert(
          { project_id: order.project_id, customer_id: order.customer_id, product_id: order.product_id, order_id: order.id, status: "active" } as never,
          { onConflict: "project_id,customer_id,product_id,order_id" },
        );
      }
      await audit(order.project_id, order.id, "payment.confirmed", { amount_cents: action.amountCents, currency: action.currency, livemode: event.livemode === true });
      await finish("processed");
      return Response.json({ ok: true, paid: true });
    }

    if (action.kind === "failed") {
      await supabaseAdmin.from("orders").update({ payment_status: "failed" }).eq("id", action.orderId).eq("project_id", action.projectId).neq("status", "paid");
      await audit(action.projectId, action.orderId, "payment.failed", {});
      await finish("processed");
      return Response.json({ ok: true });
    }

    // refunded
    const { data: order } = await supabaseAdmin.from("orders").select("id, project_id")
      .eq("payment_metadata->>payment_intent_id", action.paymentIntentId).maybeSingle();
    if (!order) { await finish("order_not_found"); return Response.json({ ok: true, ignored: "order_not_found" }); }
    if (action.fullRefund) {
      await supabaseAdmin.from("orders").update({ status: "refunded", payment_status: "refunded" }).eq("id", order.id).eq("project_id", order.project_id);
      await supabaseAdmin.from("customer_memberships").update({ status: "revoked" } as never).eq("order_id", order.id).eq("project_id", order.project_id);
    } else {
      await supabaseAdmin.from("orders").update({ payment_status: "partially_refunded" }).eq("id", order.id).eq("project_id", order.project_id);
    }
    await audit(order.project_id, order.id, action.fullRefund ? "payment.refunded" : "payment.partially_refunded", { refunded_cents: action.refundedCents });
    await finish("processed");
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[stripe-webhook] processing failed", error instanceof Error ? error.message : error);
    // Remove the log row so Stripe's automatic retry can process this event again.
    await supabaseAdmin.from("payment_webhook_events").delete().eq("id", logged.id);
    return Response.json({ error: "processing_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: { handlers: { POST: async ({ request }) => handle(request) } },
});
