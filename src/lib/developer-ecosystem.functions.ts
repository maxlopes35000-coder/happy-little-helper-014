import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ECO_SECRET_NAMES } from "@/services/developer-ecosystem";

/**
 * Exposes only configured secret NAMES, never values, and only to an Owner
 * of the selected project's organization. Authentication alone is insufficient.
 */
export const getEcosystemSecretPresence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: project, error: projectError } = await context.supabase
      .from("projects")
      .select("organization_id")
      .eq("id", data.projectId)
      .maybeSingle();

    if (projectError || !project) throw new Error("Você não tem acesso a este projeto.");

    const { data: isOwner, error: roleError } = await context.supabase.rpc("has_org_role", {
      _org: project.organization_id,
      _roles: ["Owner"],
    });

    if (roleError || isOwner !== true) {
      throw new Error("Só o Owner da organização pode consultar a disponibilidade dos provedores.");
    }

    return {
      present: ECO_SECRET_NAMES.filter((name) => Boolean(process.env[name]?.trim())),
    };
  });
