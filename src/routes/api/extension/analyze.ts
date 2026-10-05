import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });
    const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });

    const body = await request.json() as { url?: string };
    const rawUrl = String(body.url ?? "").trim();
    let parsed: URL;
    try { parsed = new URL(rawUrl); } catch { return Response.json({ error: "valid_url_required" }, { status: 400 }); }
    if (!["http:", "https:"].includes(parsed.protocol)) return Response.json({ error: "http_url_required" }, { status: 400 });

    const reportUrl = new URL("/extension-report", request.url);
    reportUrl.searchParams.set("sourceUrl", parsed.toString());

    return Response.json({
      evidenceStatus: "OBSERVADO",
      receivedAt: new Date().toISOString(),
      sourceUrl: parsed.toString(),
      reportUrl: reportUrl.toString(),
      message: "URL recebida. A extensão não baixou conteúdo de terceiro; o processamento permanece no backend da NINJA PROMAX.",
    });
  } catch {
    return Response.json({ error: "extension_analysis_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/extension/analyze" as never)({
  server: { handlers: { POST: handler } },
});