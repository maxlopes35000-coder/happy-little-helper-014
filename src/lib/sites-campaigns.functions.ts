import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { prequalify, type PrequalResult } from "@/services/campaign-prequalification";
import type { SiteCheck } from "@/services/site-health";

type Fail = { status: "forbidden" | "not_found" | "error"; message: string };

/**
 * Checks a registered site from the server (home page, robots.txt, sitemap.xml) and stores what it saw.
 * The caller must be able to edit the project; results are written with the server key because the
 * database refuses check results coming from a user session.
 */
export const checkSite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ siteId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; check: SiteCheck; checkedAt: string } | Fail> => {
    const { data: site } = await context.supabase.from("sites").select("id,project_id,base_url").eq("id", data.siteId).maybeSingle();
    if (!site) return { status: "not_found", message: "Site não encontrado." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: site.project_id });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { probeSite } = await import("@/services/site-probe.server");
    const check = await probeSite(site.base_url);
    const checkedAt = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("sites").update({ last_check: check as never, last_check_at: checkedAt }).eq("id", site.id);
    if (error) return { status: "error", message: "A verificação rodou, mas não foi possível salvar." };
    return { status: "ok", check, checkedAt };
  });

/** Computes the PREVISÃO INTERNA for a saved draft (observed channel history + landing probe) and stores it. */
export const forecastCampaignDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ draftId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; result: PrequalResult } | Fail> => {
    const { data: draft } = await context.supabase.from("campaign_drafts").select("id,project_id,channel,objective,audience_note,landing_url,keywords,headlines,descriptions,updated_at").eq("id", data.draftId).maybeSingle();
    if (!draft) return { status: "not_found", message: "Rascunho não encontrado." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: draft.project_id });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { data: rows } = await context.supabase.from("daily_metrics").select("impressions, clicks").eq("project_id", draft.project_id).ilike("channel", `${draft.channel}%`).limit(5000);
    const history = rows && rows.length ? rows.reduce((a, r) => ({ impressions: a.impressions + Number(r.impressions ?? 0), clicks: a.clicks + Number(r.clicks ?? 0) }), { impressions: 0, clicks: 0 }) : null;
    const { probeLanding } = await import("@/services/campaign-landing-probe.server");
    const landing = draft.landing_url ? await probeLanding(draft.landing_url) : null;
    const result = prequalify({
      channel: draft.channel as "meta" | "google" | "tiktok", objective: draft.audience_note ?? draft.objective, landingPageUrl: draft.landing_url ?? "",
      keywords: draft.keywords ?? [], headlines: draft.headlines ?? [], descriptions: draft.descriptions ?? [],
    }, history, landing);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Only store when the draft was not edited meanwhile (otherwise the forecast would describe old content).
    const { data: saved, error } = await supabaseAdmin.from("campaign_drafts").update({ prequal: result as never, prequal_at: new Date().toISOString() }).eq("id", draft.id).eq("updated_at", draft.updated_at).select("id");
    if (error) return { status: "error", message: "A previsão foi calculada, mas não foi possível salvar." };
    if (!saved?.length) return { status: "error", message: "O rascunho mudou durante o cálculo. Tente de novo." };
    return { status: "ok", result };
  });
