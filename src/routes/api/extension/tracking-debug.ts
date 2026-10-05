import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });
    const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });

    const body = await request.json() as { pageUrl?: string };
    const pageUrl = String(body.pageUrl ?? "").trim();
    if (!pageUrl) return Response.json({ error: "page_url_required" }, { status: 400 });
    const parsed = new URL(pageUrl);

    const { data: memberships, error: membershipError } = await supabaseAdmin
      .from("organization_members").select("organization_id").eq("user_id", auth.user.id);
    if (membershipError) return Response.json({ error: "project_lookup_failed" }, { status: 500 });
    const organizationIds = [...new Set((memberships ?? []).map((m) => m.organization_id).filter(Boolean))];
    if (!organizationIds.length) {
      return Response.json({ evidenceStatus: "OBSERVADO", status: "SEM_PROJETO", events: [], message: "Nenhum projeto acessível para esta conta." });
    }

    const { data: projects, error: projectError } = await supabaseAdmin
      .from("projects").select("id,organization_id").in("organization_id", organizationIds);
    if (projectError) return Response.json({ error: "project_lookup_failed" }, { status: 500 });

    const projectIds = (projects ?? []).map((p) => p.id);
    if (!projectIds.length) return Response.json({ evidenceStatus: "OBSERVADO", status: "SEM_PROJETO", events: [] });

    const { data: events, error: eventError } = await supabaseAdmin
      .from("tracking_events")
      .select("id,event_name,event_id,created_at,url,utm_source,utm_medium,utm_campaign,click_id,conversion_id,value_cents")
      .in("project_id", projectIds)
      .eq("url", parsed.toString())
      .order("created_at", { ascending: false })
      .limit(25);
    if (eventError) return Response.json({ error: "tracking_lookup_failed" }, { status: 500 });

    const observed = events ?? [];
    const hasPixelSignal = observed.length > 0;
    const hasUtmSignal = observed.some((event) => Boolean(event.utm_source || event.utm_medium || event.utm_campaign));
    return Response.json({
      evidenceStatus: "OBSERVADO",
      status: hasPixelSignal ? "ATIVO_OBSERVADO" : "SEM_EVENTO_OBSERVADO",
      pixel: { status: hasPixelSignal ? "SINAL_OBSERVADO" : "SEM_SINAL_OBSERVADO", eventCount: observed.length },
      utm: { status: hasUtmSignal ? "UTM_OBSERVADA" : "SEM_UTM_OBSERVADA" },
      checkedAt: new Date().toISOString(),
      pageUrl: parsed.toString(),
      events: observed,
      note: "Status baseado somente em tracking_events persistidos pela NINJA PROMAX. Ausência de evento não prova que o código da página esteja incorreto.",
    });
  } catch {
    return Response.json({ error: "tracking_debug_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/extension/tracking-debug")({
  server: { handlers: { POST: handler } },
});