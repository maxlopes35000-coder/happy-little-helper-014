import { createFileRoute } from "@tanstack/react-router";
import { getIntegrationReadiness } from "@/services/integration-readiness.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { allSecretNames } from "@/services/project-secrets";

async function handler({ request }: { request: Request }) {
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

  try {
    const authorization = request.headers.get("authorization") ?? "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });
    const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId")?.trim() ?? "";
    if (!projectId) return Response.json({ error: "project_id_required" }, { status: 400 });
    const { data: project, error: projectError } = await supabaseAdmin.from("projects").select("organization_id").eq("id", projectId).maybeSingle();
    if (projectError || !project) return Response.json({ error: "project_not_found" }, { status: 404 });
    const { data: membership, error: membershipError } = await supabaseAdmin.from("organization_members").select("role").eq("organization_id", project.organization_id).eq("user_id", auth.user.id).maybeSingle();
    if (membershipError || !membership) return Response.json({ error: "integration_readiness_forbidden" }, { status: 403 });

    const integrations = await getIntegrationReadiness(projectId, { origin: url.origin });
    const connected = integrations.filter((item) => item.status === "connected").length;
    const configured = integrations.filter((item) => item.status === "configured").length;

    return Response.json({
      evidenceStatus: "observed",
      checkedAt: new Date().toISOString(),
      summary: { connected, configured, catalog: integrations.length },
      integrations,
      // Only the NAMES of server secrets that exist — never their values.
      presentSecretNames: allSecretNames().filter((name) => Boolean(process.env[name]?.trim())),
    });
  } catch {
    return Response.json({ error: "integration_readiness_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/integrations/readiness")({
  server: { handlers: { GET: handler } },
});
