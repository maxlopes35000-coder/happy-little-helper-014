import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runAdsGuardrails } from "@/services/ads-guardrail-runtime.server";

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST" && request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  const authError = await authenticateCronRequest(request);
  if (authError) return authError;
  try {
    const result = await runAdsGuardrails();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("[NinjaAdsCron] failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "ads_guardrail_cron_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/cron/ads-control")({
  server: { handlers: { GET: handler, POST: handler } },
});
