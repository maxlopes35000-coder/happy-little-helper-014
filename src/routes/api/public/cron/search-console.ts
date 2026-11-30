import { createFileRoute } from "@tanstack/react-router";
import { authenticateAnyCronRequest } from "@/lib/cron-auth.server";

/** Hourly: refreshes the 28-day Google search snapshot of up to 5 sites not read in the last 20 h (oldest first), so each site updates about once a day. */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateAnyCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { refreshSiteSearch, isConnected } = await import("@/lib/search-console.server");
    if (!isConnected()) return Response.json({ ok: true, skipped: "not_connected" });
    const { data: sites, error } = await db.from("sites").select("id,base_url").limit(500);
    if (error) throw error;
    const { data: snaps } = await db.from("site_search_snapshots").select("site_id,refreshed_at,status");
    const last = new Map((snaps ?? []).map((s) => [s.site_id, s]));
    const cutoff = Date.now() - 20 * 3600_000;
    // Sites waiting for the person to choose a property are skipped until they choose.
    const due = (sites ?? [])
      .filter((s) => { const p = last.get(s.id); return !p || (p.status !== "escolher_propriedade" && new Date(p.refreshed_at).getTime() < cutoff); })
      .sort((a, b) => new Date(last.get(a.id)?.refreshed_at ?? 0).getTime() - new Date(last.get(b.id)?.refreshed_at ?? 0).getTime())
      .slice(0, 5);
    const results = [];
    for (const s of due) {
      const r = await refreshSiteSearch(s);
      results.push({ site: s.id, status: r.status });
      if (r.message?.includes("pausa")) break; // 429: stop the batch and retry on the next run
    }
    return Response.json({ ok: true, results });
  } catch (error) {
    console.error("[search-console] failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "search_console_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/search-console")({
  server: { handlers: { GET: handler, POST: handler } },
});
