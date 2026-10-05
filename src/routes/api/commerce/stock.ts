import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Body = { projectId?: string; skuId?: string; delta?: number };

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
    const skuId = body.skuId?.trim();
    const delta = Number(body.delta);

    if (!projectId || !skuId || !Number.isInteger(delta) || delta === 0) {
      return Response.json({ error: "invalid_stock_adjustment" }, { status: 422 });
    }
    if (delta < -100000 || delta > 100000) {
      return Response.json({ error: "stock_adjustment_out_of_range" }, { status: 422 });
    }

    const { data: membership } = await supabaseAdmin
      .from("organization_members")
      .select("id, role, organization_id")
      .eq("user_id", authData.user.id)
      .in("role", ["Owner", "Admin", "Manager"])
      .limit(1)
      .maybeSingle();
    if (!membership) return Response.json({ error: "management_access_required" }, { status: 403 });

    const { data: project } = await supabaseAdmin
      .from("projects")
      .select("id, organization_id")
      .eq("id", projectId)
      .eq("organization_id", membership.organization_id)
      .maybeSingle();
    if (!project) return Response.json({ error: "project_access_denied" }, { status: 403 });

    const { data: sku } = await supabaseAdmin
      .from("physical_skus")
      .select("id, project_id")
      .eq("id", skuId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (!sku) return Response.json({ error: "sku_not_found" }, { status: 404 });

    const { data: updated, error } = await supabaseAdmin.rpc("commerce_adjust_stock", {
      _sku: skuId,
      _delta: delta,
      _reason: "ajuste operacional C8 via servidor",
    });
    if (error) {
      console.error("[C8CommerceStock] adjustment failed", { code: error.code });
      return Response.json({ error: "stock_adjustment_failed" }, { status: 409 });
    }

    return Response.json({ stockOnHand: updated });
  } catch (error) {
    console.error("[C8CommerceStock] request failed", error);
    return Response.json({ error: "stock_adjustment_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/commerce/stock" as never)({
  server: { handlers: { POST: handler } },
});
