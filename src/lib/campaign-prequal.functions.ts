import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { prequalify } from "@/services/campaign-prequalification";
import { probeLanding } from "@/services/campaign-landing-probe.server";

const schema = z.object({
  projectId: z.string().uuid(),
  channel: z.enum(["google", "meta", "tiktok"]),
  objective: z.string().max(500).optional(),
  landingPageUrl: z.string().max(2000).optional(),
  keywords: z.array(z.string().max(200)).max(200),
  headlines: z.array(z.string().max(200)).max(50),
  descriptions: z.array(z.string().max(300)).max(20),
});

export const runCampaignPrequal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data, context }) => {
    // Histórico OBSERVADO do próprio projeto/canal (RLS aplicada como usuário).
    const { data: rows } = await context.supabase.from("daily_metrics").select("impressions, clicks, channel").eq("project_id", data.projectId).ilike("channel", `${data.channel}%`).limit(5000);
    const history = (rows ?? []).reduce((a, r) => ({ impressions: a.impressions + Number(r.impressions ?? 0), clicks: a.clicks + Number(r.clicks ?? 0) }), { impressions: 0, clicks: 0 });
    const landing = data.landingPageUrl ? await probeLanding(data.landingPageUrl) : null;
    const { projectId: _p, ...draft } = data;
    return prequalify({ ...draft, objective: data.objective ?? "", ...(data.landingPageUrl ? { landingPageUrl: data.landingPageUrl } : {}) }, rows && rows.length ? history : null, landing);
  });
