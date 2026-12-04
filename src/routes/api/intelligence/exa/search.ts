import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { searchExa } from "@/lib/exa-research.server";

const MAX_BODY_BYTES = 8_000;
const ALLOWED_ROLES = new Set(["Owner", "Admin"]);

function jsonError(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/intelligence/exa/search")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authorization = request.headers.get("authorization") ?? "";
        const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
        if (!token) return jsonError("authentication_required", 401);

        const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !auth.user) return jsonError("invalid_session", 401);

        let body: unknown;
        try {
          const reader = request.body?.getReader();
          if (!reader) return jsonError("invalid_json", 400);
          const chunks: Uint8Array[] = [];
          let total = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > MAX_BODY_BYTES) {
              await reader.cancel();
              return jsonError("request_too_large", 413);
            }
            chunks.push(value);
          }
          const bytes = new Uint8Array(total);
          let offset = 0;
          for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
          body = JSON.parse(new TextDecoder().decode(bytes));
        } catch {
          return jsonError("invalid_json", 400);
        }
        if (!body || typeof body !== "object" || Array.isArray(body)) return jsonError("invalid_request", 400);
        const input = body as Record<string, unknown>;
        const projectId = typeof input.projectId === "string" ? input.projectId : "";
        const query = typeof input.query === "string" ? input.query : "";
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
          return jsonError("valid_project_id_required", 400);
        }
        if (query.trim().length < 3 || query.trim().length > 500) return jsonError("invalid_query", 400);

        const { data: project, error: projectError } = await supabaseAdmin
          .from("projects")
          .select("organization_id")
          .eq("id", projectId)
          .maybeSingle();
        if (projectError || !project) return jsonError("project_not_found", 404);

        const { data: membership, error: membershipError } = await supabaseAdmin
          .from("organization_members")
          .select("role")
          .eq("organization_id", project.organization_id)
          .eq("user_id", auth.user.id)
          .maybeSingle();
        if (membershipError || !membership) return jsonError("forbidden", 403);
        if (!ALLOWED_ROLES.has(String(membership.role))) return jsonError("insufficient_role", 403);

        const numResults = typeof input.numResults === "number" && Number.isFinite(input.numResults)
          ? Math.max(1, Math.min(15, Math.floor(input.numResults)))
          : 10;
        const parseDomains = (value: unknown): string[] | undefined => {
          if (value === undefined) return undefined;
          if (!Array.isArray(value) || value.length > 10) throw new Error("invalid_domains");
          const domains = value.map((item) => {
            if (typeof item !== "string" || item.length > 253 || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,}$/i.test(item.trim())) {
              throw new Error("invalid_domains");
            }
            return item.trim().toLowerCase();
          });
          return [...new Set(domains)];
        };
        let includeDomains: string[] | undefined;
        let excludeDomains: string[] | undefined;
        try {
          includeDomains = parseDomains(input.includeDomains);
          excludeDomains = parseDomains(input.excludeDomains);
        } catch {
          return jsonError("invalid_domains", 400);
        }

        const result = await searchExa(query, {
          numResults,
          ...(includeDomains ? { includeDomains } : {}),
          ...(excludeDomains ? { excludeDomains } : {}),
          ...(typeof input.startPublishedDate === "string" ? { startPublishedDate: input.startPublishedDate } : {}),
          ...(typeof input.endPublishedDate === "string" ? { endPublishedDate: input.endPublishedDate } : {}),
        });
        const status = result.status === "ok" ? 200
          : result.status === "not_configured" ? 503
          : result.status === "invalid" ? 400
          : result.status === "rate_limited" ? 429 : 502;
        return Response.json(result, {
          status,
          headers: {
            "Cache-Control": "no-store",
            ...(result.status === "rate_limited" ? { "Retry-After": String(result.retryAfterSeconds ?? 60) } : {}),
          },
        });
      },
    },
  },
});
