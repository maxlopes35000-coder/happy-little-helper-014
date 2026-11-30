import { createFileRoute } from "@tanstack/react-router";
import { authenticateAnyCronRequest } from "@/lib/cron-auth.server";

/** A cada 30 min: relê só o que mudou no GitHub para até 3 projetos conectados (Cérebro do Projeto). */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateAnyCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { runIndex } = await import("@/lib/project-brain.server");
    const { data } = await supabaseAdmin.from("github_brain_connections").select("project_id").eq("status", "connected").order("updated_at", { ascending: true }).limit(3);
    const results = [];
    for (const row of data ?? []) {
      const r = await runIndex(row.project_id, null);
      results.push({ ok: r.ok, fetched: r.fetched, pending: r.pending });
    }
    return Response.json({ ok: true, projects: results.length, results });
  } catch (error) {
    console.error("[project-brain] cron failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "project_brain_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/project-brain")({
  server: { handlers: { GET: handler, POST: handler } },
});
