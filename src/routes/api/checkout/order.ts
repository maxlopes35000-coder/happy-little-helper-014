import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Body = {
  projectId?: string;
  offerId?: string;
  idempotencyKey?: string;
  visitorId?: string | null;
  sessionId?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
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
    const projectId = body.projectId?.trim();
    const offerId = body.offerId?.trim();
    const idempotencyKey = body.idempotencyKey?.trim();

    if (!projectId || !offerId || !idempotencyKey) {
      return Response.json({ error: "checkout_order_fields_required" }, { status: 400 });
    }
    if (idempotencyKey.length > 160) {
      return Response.json({ error: "invalid_idempotency_key" }, { status: 422 });
    }

    const { data: project } = await supabaseAdmin
      .from("projects")
      .select("id, organization_id")
      .eq("id", projectId)
      .maybeSingle();
    if (!project) return Response.json({ error: "project_not_found" }, { status: 404 });

    const { data: membership } = await supabaseAdmin
      .from("organization_members")
      .select("id")
      .eq("organization_id", project.organization_id)
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (!membership) return Response.json({ error: "project_access_denied" }, { status: 403 });

    const { data: existing } = await supabaseAdmin
      .from("orders")
      .select("id, amount_cents, currency, offer_id, product_id, status")
      .eq("project_id", projectId)
      .eq("checkout_idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existing) {
      return Response.json({ order: existing, reused: true });
    }

    const { data: offer, error: offerError } = await supabaseAdmin
      .from("offers")
      .select("id, project_id, product_id, price_cents, currency, status")
      .eq("id", offerId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (offerError) throw offerError;
    if (!offer) return Response.json({ error: "offer_not_found" }, { status: 404 });
    if (String(offer.status) !== "active") return Response.json({ error: "offer_not_active" }, { status: 409 });

    const amountCents = Number(offer.price_cents);
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return Response.json({ error: "invalid_offer_amount" }, { status: 422 });
    }

    const currency = String(offer.currency || "BRL").toUpperCase();
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        project_id: projectId,
        amount_cents: amountCents,
        fee_cents: 0,
        status: "pending",
        payment_status: "pending",
        currency,
        product_id: offer.product_id ?? null,
        offer_id: offer.id,
        visitor_id: body.visitorId ?? null,
        session_id: body.sessionId ?? null,
        utm_source: body.utmSource ?? null,
        utm_medium: body.utmMedium ?? null,
        utm_campaign: body.utmCampaign ?? null,
        utm_term: body.utmTerm ?? null,
        utm_content: body.utmContent ?? null,
        checkout_idempotency_key: idempotencyKey,
      })
      .select("id, amount_cents, currency, offer_id, product_id, status")
      .single();

    if (orderError) {
      if (orderError.code === "23505") {
        const { data: raced } = await supabaseAdmin
          .from("orders")
          .select("id, amount_cents, currency, offer_id, product_id, status")
          .eq("project_id", projectId)
          .eq("checkout_idempotency_key", idempotencyKey)
          .maybeSingle();
        if (raced) return Response.json({ order: raced, reused: true });
      }
      throw orderError;
    }

    return Response.json({ order, reused: false });
  } catch (error) {
    console.error("[NinjaCheckoutOrder] failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "checkout_order_creation_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/checkout/order")({
  server: { handlers: { POST: handler },
  },
});
