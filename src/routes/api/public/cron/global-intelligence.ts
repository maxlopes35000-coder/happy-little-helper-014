import { createFileRoute } from "@tanstack/react-router";
import { authenticateAnyCronRequest } from "@/lib/cron-auth.server";

async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateAnyCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { runNinjaGlobalIntelligenceEngine } = await import("@/services/global-intelligence/engine.server");
    const summary = await runNinjaGlobalIntelligenceEngine();
    return Response.json({ ok: true, ...summary });
  } catch (error) {
    console.error("[NinjaGlobalIntelligenceEngine] failed", error);
    return Response.json({ ok: false, error: "global_intelligence_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/global-intelligence")({
  server: { handlers: { GET: handler, POST: handler } },
});
