import { createFileRoute } from "@tanstack/react-router";
import { refreshDueIntegrationConnections } from "@/services/integration-accounts.server";

export const Route = createFileRoute("/api/integrations/refresh")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.NINJA_INTEGRATION_CRON_SECRET?.trim();
        const supplied = request.headers.get("x-ninja-cron-secret")?.trim()
          ?? (request.headers.get("authorization")?.startsWith("Bearer ") ? request.headers.get("authorization")!.slice(7).trim() : "");
        const vercelSecret = process.env.CRON_SECRET?.trim();
        if ((!expected && !vercelSecret) || !supplied || (supplied !== expected && supplied !== vercelSecret)) {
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
