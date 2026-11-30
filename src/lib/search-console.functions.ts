import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Fail = { status: "forbidden" | "not_found" | "error"; message: string };
type Ctx = { supabase: SupabaseClient<Database> };

async function editableSite(context: Ctx, siteId: string): Promise<{ id: string; base_url: string } | Fail> {
  const { data: site } = await context.supabase.from("sites").select("id,project_id,base_url").eq("id", siteId).maybeSingle();
  if (!site) return { status: "not_found", message: "Site não encontrado." };
  const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: site.project_id });
  if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
  return { id: site.id, base_url: site.base_url };
}

/** Reads Google's last 28 days for a site (verified property only) and stores the snapshot. */
export const refreshSiteSearchData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ siteId: z.string().uuid(), property: z.string().max(300).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const site = await editableSite(context as unknown as Ctx, data.siteId);
    if ("status" in site) return site;
    const { refreshSiteSearch } = await import("@/lib/search-console.server");
    try { return { status: "ok" as const, result: await refreshSiteSearch(site, data.property ?? null) }; }
    catch { return { status: "error" as const, message: "Não foi possível salvar o resultado." }; }
  });

/** Step 1 of proving ownership: Google's verification tag for this site (the person pastes it in the site's <head>). */
export const searchConsoleVerificationTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ siteId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; tag: string } | Fail> => {
    const site = await editableSite(context as unknown as Ctx, data.siteId);
    if ("status" in site) return site;
    const { gsc, isConnected } = await import("@/lib/search-console.server");
    if (!isConnected()) return { status: "error", message: "Search Console não está conectado a este app." };
    try {
      const json = (await gsc("/siteVerification/v1/token", { method: "POST", body: { site: { identifier: `${site.base_url}/`, type: "SITE" }, verificationMethod: "META" } })) as { token?: string };
      return json.token ? { status: "ok", tag: json.token } : { status: "error", message: "O Google não devolveu o código." };
    } catch { return { status: "error", message: "O Google não respondeu agora." }; }
  });

/** Step 2: asks Google to check the tag on the live site, then adds the site to Search Console and reads its data. */
export const searchConsoleVerifySite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ siteId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; property: string | null } | Fail | { status: "tag_missing"; message: string }> => {
    const site = await editableSite(context as unknown as Ctx, data.siteId);
    if ("status" in site) return site;
    const { gsc, SearchConsoleError, refreshSiteSearch } = await import("@/lib/search-console.server");
    const identifier = `${site.base_url}/`;
    try {
      await gsc("/siteVerification/v1/webResource", { method: "POST", query: { verificationMethod: "META" }, body: { site: { identifier, type: "SITE" } } });
    } catch (e) {
      if (e instanceof SearchConsoleError && e.status === 400) return { status: "tag_missing", message: "O Google não encontrou o código na página inicial do site. Confira se ele está dentro do <head> e se o site já foi atualizado." };
      return { status: "error", message: "O Google não conseguiu verificar agora." };
    }
    try { await gsc(`/webmasters/v3/sites/${encodeURIComponent(identifier)}`, { method: "PUT" }); }
    catch { return { status: "error", message: "Site verificado, mas o Google não o adicionou ao Search Console agora. Tente de novo." }; }
    const r = await refreshSiteSearch(site).catch(() => null);
    return { status: "ok", property: r?.property ?? null };
  });
