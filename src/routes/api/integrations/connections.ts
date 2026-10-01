import { createFileRoute } from "@tanstack/react-router";
import { disconnectIntegration, listIntegrationConnections } from "@/services/integration-accounts.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function authenticate(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!accessToken) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
  return error || !data.user ? null : data.user;
}

export const Route = createFileRoute("/api/integrations/connections")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "invalid_session" }, { status: 401 });
        const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
        if (!projectId) return Response.json({ error: "project_id_required" }, { status: 400 });
        try {
          const connections = await listIntegrationConnections(projectId, user.id);
          return Response.json({ source: "OBSERVADO", connections });
        } catch (error) {
          const message = error instanceof Error ? error.message : "integration_connections_read_failed";
          return Response.json({ error: message === "integration_management_forbidden" ? message : "integration_connections_read_failed" }, { status: 400 });
        }
      },
      DELETE: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "invalid_session" }, { status: 401 });
        const body = await request.json().catch(() => ({})) as { projectId?: string; connectionId?: string };
        if (!body.projectId || !body.connectionId) return Response.json({ error: "project_id_and_connection_id_required" }, { status: 400 });
        try {
          const result = await disconnectIntegration({ projectId: body.projectId, connectionId: body.connectionId, userId: user.id });
          return Response.json({ source: "OBSERVADO", connection: result });
        } catch (error) {
          const message = error instanceof Error ? error.message : "integration_disconnect_failed";
          return Response.json({ error: message === "integration_management_forbidden" ? message : "integration_disconnect_failed" }, { status: 400 });
        }
      },
    },
  },
});
