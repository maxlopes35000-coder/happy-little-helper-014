import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const ALLOWED_ROLES = new Set(["Owner", "Admin", "Editor", "Viewer"]);

async function assertWorkspaceMember(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from("organization_members")
    .select("role")
    .eq("user_id", userId)
    .limit(10);
  if (error) throw new Error("Não foi possível verificar sua permissão de acesso.");
  if (!(data ?? []).some((m: { role?: string }) => ALLOWED_ROLES.has(String(m.role)))) {
    throw new Error("Acesso restrito a membros autorizados da organização.");
  }
}

/** Estado real no servidor das fontes de primeira parte (GSC/GA4) e adaptadores externos. */
export const getFirstPartyStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { projectId: string }) => ({
    projectId: typeof input?.projectId === "string" && /^[0-9a-f-]{36}$/i.test(input.projectId) ? input.projectId : "",
  }))
  .handler(async ({ data, context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    if (!data.projectId) throw new Error("Projeto ativo inválido.");
    const { readFirstPartyStatus } = await import("@/lib/first-party-analytics.server");
    return readFirstPartyStatus(data.projectId, context.userId);
  });

/** Consulta sob demanda ao Google Search Console (list -> select -> query, com cache TTL e deduplicação). */
export const querySearchConsoleReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { projectId: string; selectedSiteUrl?: string | null; days?: number; forceRefresh?: boolean }) => ({
    projectId: typeof input?.projectId === "string" && /^[0-9a-f-]{36}$/i.test(input.projectId) ? input.projectId : "",
    selectedSiteUrl: typeof input?.selectedSiteUrl === "string" && input.selectedSiteUrl.trim() ? input.selectedSiteUrl.trim() : null,
    days: typeof input?.days === "number" && Number.isFinite(input.days) ? Math.max(7, Math.min(90, Math.floor(input.days))) : 28,
    forceRefresh: Boolean(input?.forceRefresh),
  }))
  .handler(async ({ data, context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    if (!data.projectId) throw new Error("Projeto ativo inválido.");
    const { collectSearchConsoleSnapshot } = await import("@/lib/first-party-analytics.server");
    return collectSearchConsoleSnapshot({ ...data, userId: context.userId });
  });

/** Consulta sob demanda ao GA4 Data API (retorna aguardando_autorizacao quando conectado só via Measurement ID). */
export const queryGa4Report = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { projectId: string; selectedPropertyId?: string | null; days?: number; forceRefresh?: boolean }) => ({
    projectId: typeof input?.projectId === "string" && /^[0-9a-f-]{36}$/i.test(input.projectId) ? input.projectId : "",
    selectedPropertyId: typeof input?.selectedPropertyId === "string" && /^\d+$/.test(input.selectedPropertyId.trim()) ? input.selectedPropertyId.trim() : null,
    days: typeof input?.days === "number" && Number.isFinite(input.days) ? Math.max(7, Math.min(90, Math.floor(input.days))) : 28,
    forceRefresh: Boolean(input?.forceRefresh),
  }))
  .handler(async ({ data, context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    if (!data.projectId) throw new Error("Projeto ativo inválido.");
    const { collectGa4Snapshot } = await import("@/lib/first-party-analytics.server");
    return collectGa4Snapshot({ ...data, userId: context.userId });
  });