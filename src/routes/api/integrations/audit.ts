import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/integrations/audit")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const authorization = request.headers.get("authorization") ?? "";
        const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
        if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });
        const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });
        const url = new URL(request.url);
        const projectId = url.searchParams.get("projectId") ?? "";
        if (!projectId) return Response.json({ error: "project_id_required" }, { status: 400 });
        const { data: project, error: projectError } = await supabaseAdmin
          .from("projects")
          .select("organization_id")
          .eq("id", projectId)
          .maybeSingle();
        if (projectError || !project) return Response.json({ error: "project_not_found" }, { status: 404 });
        const { data: membership, error: membershipError } = await supabaseAdmin
          .from("organization_members")
          .select("role")
          .eq("organization_id", project.organization_id)
          .eq("user_id", auth.user.id)
          .maybeSingle();
        if (membershipError || !membership) return Response.json({ error: "integration_audit_forbidden" }, { status: 403 });

        const { data, error } = await supabaseAdmin
          .from("integration_audit_logs")
          .select("id,connection_id,provider_id,action,outcome,safe_metadata,created_at")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) return Response.json({ error: "integration_audit_read_failed" }, { status: 500 });
        return Response.json({ source: "OBSERVADO", actor: auth.user.id, logs: data ?? [] });
      },
    },
  },
});
