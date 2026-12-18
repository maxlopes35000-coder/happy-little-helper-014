import { createFileRoute } from "@tanstack/react-router";
import { getIntegrationReadiness, type IntegrationReadiness } from "@/services/integration-readiness.server";
import { allSecretNames } from "@/services/project-secrets";
import { resolveRequestSession } from "@/integrations/supabase/request-session";
import { authorizeReadinessRequest } from "@/services/integration-readiness-auth.server";

/** What the connect buttons need to know, derived from the real readiness rows (never a guess). */
function providerMap(integrations: IntegrationReadiness[]) {
  return Object.fromEntries(
    integrations.map((item) => {
      const setup = item.setup;
      const ready =
        setup?.kind === "pronto" ||
        (setup?.kind === "plataforma" && setup.verified === "verificado");
      const missing = setup?.kind === "faltam_chaves" ? setup.keys : [];
      return [item.id, { ready, missing }];
    }),
  );
}

async function handler({ request }: { request: Request }) {
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

  const session = await resolveRequestSession(request);
  if (!session.ok) {
    return Response.json(
      { error: session.failure.code === "expired_token" ? "session_expired" : "invalid_session" },
      { status: session.failure.status },
    );
  }

  try {
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId")?.trim() ?? "";

    // Reads go through the user-scoped client: RLS (is_org_member) is the authority, not the service role.
    const authorization = await authorizeReadinessRequest({
      userId: session.session.userId,
      projectId,
      readProject: async (id) => {
        const { data, error } = await session.session.client
          .from("projects")
          .select("organization_id")
          .eq("id", id)
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      readMembership: async (organizationId, userId) => {
        const { data, error } = await session.session.client
          .from("organization_members")
          .select("role")
          .eq("organization_id", organizationId)
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw error;
        return data;
      },
    });
    if (!authorization.ok) {
      return Response.json({ error: authorization.error }, { status: authorization.status });
    }

    const integrations = await getIntegrationReadiness(projectId, { origin: url.origin });
    const connected = integrations.filter((item) => item.status === "connected").length;
    const configured = integrations.filter((item) => item.status === "configured").length;

    return Response.json({
      evidenceStatus: "observed",
      checkedAt: new Date().toISOString(),
      summary: { connected, configured, catalog: integrations.length },
      integrations,
      providers: providerMap(integrations),
      // Only the NAMES of server secrets that exist — never their values.
      presentSecretNames: allSecretNames().filter((name) => Boolean(process.env[name]?.trim())),
    });
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "unknown";
    console.error("[integrations/readiness] failed", code);
    return Response.json({ error: "integration_readiness_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/integrations/readiness")({
  server: { handlers: { GET: handler } },
});
