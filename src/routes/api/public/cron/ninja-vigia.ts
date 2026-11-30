import { createFileRoute } from "@tanstack/react-router";
import { authenticateAnyCronRequest } from "@/lib/cron-auth.server";

/** De hora em hora: a vigia revisa o globo e o banco, resolve só o que é leve e manda o pesado para o Caixa Ninja. */
async function handler({ request }: { request: Request }) {
  const authFailure = await authenticateAnyCronRequest(request);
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
  server: { handlers: { GET: handler, POST: handler } },
});
