import { createFileRoute } from "@tanstack/react-router";
import { processOrganicPublicationQueue } from "@/services/organic-publication.server";
import { authenticateAnyCronRequest } from "@/lib/cron-auth.server";

async function handler({ request }: { request: Request }) {
  const rejected = await authenticateAnyCronRequest(request);
  if (rejected) return rejected;
  try {
    return Response.json(await processOrganicPublicationQueue({ maxItems: 2 }), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "organic_worker_failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export const Route = createFileRoute("/api/organic-publication/worker")({ server: { handlers: { GET: handler, POST: handler } } });