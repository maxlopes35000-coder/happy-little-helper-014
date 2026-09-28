import { createFileRoute } from "@tanstack/react-router";
import { createCheckoutPayment } from "@/services/checkout-payment-runtime.server";
import { resolveSalesCheckoutRoute, validateSalesCheckout, type BillingInterval, type SalesPaymentMethod } from "@/services/ninja-sales-payment-suite";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Body = {
  orderId?: string;
  projectId?: string;
  offerId?: string;
  countryCode?: string;
  paymentMethod?: SalesPaymentMethod;
  billingInterval?: BillingInterval;
  affiliateCode?: string;
  description?: string;
};

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const authorization = request.headers.get("authorization") ?? "";
    const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!accessToken) return Response.json({ error: "authentication_required" }, { status: 401 });

    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    if (authError || !authData.user) return Response.json({ error: "invalid_session" }, { status: 401 });

    const body = (await request.json()) as Body;
    const orderId = body.orderId?.trim();
    const projectId = body.projectId?.trim();
    const offerId = body.offerId?.trim();
    if (!orderId || !projectId || !offerId || !body.paymentMethod) {
      return Response.json({ error: "checkout_payment_fields_required" }, { status: 400 });
    }

    const { data: project } = await supabaseAdmin.from("projects").select("id, organization_id").eq("id", projectId).maybeSingle();
    if (!project) return Response.json({ error: "project_not_found" }, { status: 404 });
    const { data: membership } = await supabaseAdmin.from("organization_members").select("id").eq("organization_id", project.organization_id).eq("user_id", authData.user.id).maybeSingle();
    if (!membership) return Response.json({ error: "project_access_denied" }, { status: 403 });

    const { data: order, error: orderError } = await supabaseAdmin.from("orders")
      .select("id, project_id, amount_cents, currency, status")
      .eq("id", orderId).eq("project_id", projectId).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return Response.json({ error: "order_not_found" }, { status: 404 });
    if (String(order.status) === "paid") return Response.json({ error: "order_already_paid" }, { status: 409 });

    const { data: checkoutSession } = await supabaseAdmin.from("checkout_sessions" as never)
      .select("id, offer_id" as never)
      .eq("project_id", projectId).eq("order_id", orderId).eq("offer_id", offerId).maybeSingle();
    if (!checkoutSession) return Response.json({ error: "checkout_session_not_found" }, { status: 404 });

    const email = authData.user.email?.trim().toLowerCase() ?? null;
    if (email) {
      const { data: existingCustomer } = await supabaseAdmin.from("customers").select("id").eq("project_id", projectId).eq("email", email).maybeSingle();
      let customerId = existingCustomer?.id ?? null;
      if (!customerId) {
        const { data: createdCustomer, error: customerError } = await supabaseAdmin.from("customers")
          .insert({ project_id: projectId, email, name: String(authData.user.user_metadata?.full_name ?? email.split("@")[0]) })
          .select("id").single();
        if (customerError) throw customerError;
        customerId = createdCustomer.id;
      }
      const { error: customerLinkError } = await supabaseAdmin.from("orders").update({ customer_id: customerId }).eq("id", orderId).eq("project_id", projectId);
      if (customerLinkError) throw customerLinkError;
    }

    const currency = String(order.currency);
    const countryCode = body.countryCode?.trim().toUpperCase() || null;
    const billingInterval = body.billingInterval ?? "one_time";
    const context = { countryCode, currency, paymentMethod: body.paymentMethod, billingInterval };
    const route = resolveSalesCheckoutRoute(context);
    const validation = validateSalesCheckout(context);
    if (validation.length) return Response.json({ error: validation[0] }, { status: 422 });

    const amountCents = Number(order.amount_cents);
    if (!Number.isInteger(amountCents) || amountCents <= 0) return Response.json({ error: "invalid_order_amount" }, { status: 422 });

    const origin = request.headers.get("origin") ?? process.env["PUBLIC_APP_URL"] ?? "http://localhost:3000";
    const idempotencyKey = `payment:${orderId}:${billingInterval}:${body.paymentMethod}`;
    const result = await createCheckoutPayment({
      amountCents,
      currency: route.currency,
      idempotencyKey,
      description: body.description ?? "NINJA PROMAX — compra",
      countryCode,
      preferredMethod: body.paymentMethod,
      metadata: {
        order_id: orderId,
        offer_id: offerId,
        project_id: projectId,
        payment_method: body.paymentMethod,
        billing_interval: billingInterval,
        country_code: countryCode ?? "",
        affiliate_code: body.affiliateCode ?? "",
        checkout_origin: origin,
      },
    });

    const providerPaymentId = result.payment.providerPaymentId;
    const { error: updateError } = await supabaseAdmin.from("orders").update({
      payment_provider: result.route.provider,
      provider_payment_id: providerPaymentId,
      payment_method: body.paymentMethod,
      billing_interval: billingInterval,
      status: "pending",
    } as never).eq("id", orderId).eq("project_id", projectId);
    if (updateError) throw updateError;

    return Response.json({
      provider: result.route.provider,
      paymentId: providerPaymentId,
      status: result.payment.status,
      checkoutUrl: result.payment.checkoutUrl ?? null,
      clientSecret: result.payment.clientSecret ?? null,
      currency: result.route.currency,
      amountCents,
    });
  } catch (error) {
    console.error("[NinjaCheckoutPayment] failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "payment_initialization_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/checkout/payment")({
  server: { handlers: { POST: handler } },
});
