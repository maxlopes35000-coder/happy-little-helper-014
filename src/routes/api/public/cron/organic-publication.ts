import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Every 10 min: sends up to 2 due items of the free-publication queue through the official Google APIs. */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { processOrganicPublicationQueue } = await import("@/services/organic-publication.server");
    return Response.json({ ok: true, ...(await processOrganicPublicationQueue({ maxItems: 2 })) });
  } catch (error) {
    console.error("[organic-publication] failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "organic_publication_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/organic-publication")({
  server: { handlers: { POST: handler } },
});
