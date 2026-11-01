import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Hourly: runs the Radar sources that are due (each source keeps its own cadence in radar_sources). */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { collectDueRadarSources } = await import("@/lib/radar-collect.server");
    const results = await collectDueRadarSources(2);
    return Response.json({ ok: true, results: results.map((r) => ({ slug: r.slug, status: r.status, rows: r.rows })) });
  } catch (error) {
    console.error("[radar-collect] failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "radar_collect_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/radar-collect")({
  server: { handlers: { POST: handler } },
});
