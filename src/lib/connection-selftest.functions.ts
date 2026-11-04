import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildSelfTest, type SelfTestRow } from "@/services/connection-selftest";
import { allSecretNames } from "@/services/project-secrets";

/** "Testar tudo": runs every integration check now for the active project. Only secret NAMES leave the server. */
export const runConnectionSelfTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), origin: z.string().url().regex(/^https?:\/\/[^/]+$/) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; rows: SelfTestRow[]; checkedAt: string; canWrite: boolean } | { status: "forbidden" | "error"; message: string }> => {
    const { data: canRead } = await context.supabase.rpc("can_access_project", { _project: data.projectId });
    if (canRead !== true) return { status: "forbidden", message: "Você não participa deste projeto." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: data.projectId });
    try {
      const { getIntegrationReadiness } = await import("@/services/integration-readiness.server");
      const items = await getIntegrationReadiness(data.projectId, { origin: data.origin });
      const present = new Set(allSecretNames().filter((name) => Boolean(process.env[name]?.trim())));
      const rows = buildSelfTest(items.map((i) => ({ id: i.id, name: i.name, status: i.status, auth: i.auth, reason: i.reason, setup: i.setup })), { presentSecretNames: present, canWrite: canWrite === true });
      return { status: "ok", rows, checkedAt: new Date().toISOString(), canWrite: canWrite === true };
    } catch (error) {
      console.error("[selftest] failed", error instanceof Error ? error.message : error);
      return { status: "error", message: "A verificação das integrações falhou no servidor." };
    }
  });
