import { createFileRoute } from "@tanstack/react-router";

/**
 * Public URL that Kiwify, Hotmart or any platform posts to. Nothing is read or written before the
 * provider signature/token is checked against the endpoint's server-only secret.
 */
export const Route = createFileRoute("/api/public/webhooks/inbound/$endpointId")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const raw = await request.text();
        const { processInbound } = await import("@/lib/inbound-webhook.server");
        const outcome = await processInbound(params.endpointId, { raw, url: request.url, headers: request.headers });
        return Response.json(outcome.body, { status: outcome.status });
      },
      GET: async () => Response.json({ ok: true, info: "Envie avisos com POST. Esta URL só aceita avisos assinados." }),
    },
  },
});
