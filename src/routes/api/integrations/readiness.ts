import { createFileRoute } from "@tanstack/react-router";
import { getIntegrationReadiness } from "@/services/integration-readiness.server";

async function handler({ request }: { request: Request }) {
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

  try {
    const integrations = await getIntegrationReadiness();
    const connected = integrations.filter((item) => item.status === "connected").length;
    const configured = integrations.filter((item) => item.status === "configured").length;

    return Response.json({
      evidenceStatus: "observed",
      checkedAt: new Date().toISOString(),
      summary: { connected, configured, catalog: integrations.length },
      integrations,
    });
  } catch {
    return Response.json({ error: "integration_readiness_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/integrations/readiness")({
  server: { handlers: { GET: handler } },
});
