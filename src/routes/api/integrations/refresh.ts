import { createFileRoute } from "@tanstack/react-router";
import { refreshDueIntegrationConnections } from "@/services/integration-accounts.server";

export const Route = createFileRoute("/api/integrations/refresh")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.NINJA_INTEGRATION_CRON_SECRET?.trim();
        const supplied = request.headers.get("x-ninja-cron-secret")?.trim();
        if (!expected || !supplied || supplied !== expected) {
          return Response.json({ error: "cron_authentication_required" }, { status: 401 });
        }
        try {
          const results = await refreshDueIntegrationConnections(25);
          return Response.json({ source: "OBSERVADO", refreshed: results.length, results });
        } catch {
          return Response.json({ error: "integration_refresh_failed" }, { status: 500 });
        }
      },
    },
  },
});
