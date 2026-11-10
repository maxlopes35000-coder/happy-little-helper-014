import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** De hora em hora: a vigia revisa o globo e o banco, resolve só o que é leve e manda o pesado para o Caixa Ninja. */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { rodarVigia } = await import("@/lib/ninja-vigia.server");
    return Response.json({ ok: true, ...(await rodarVigia()) });
  } catch (error) {
    console.error("[ninja-vigia] failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "vigia_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/ninja-vigia")({
  server: { handlers: { POST: handler } },
});
