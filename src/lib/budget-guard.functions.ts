import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateGuardInput } from "@/services/budget-guard";

export type SaveGuardResult = { status: "saved" } | { status: "forbidden" | "invalid" | "error"; message: string };

/** Saves one campaign's caps after checking edit permission and that the campaign belongs to the project. Never touches the ad platform. */
export const saveCampaignGuard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    projectId: z.string().uuid(),
    campaignId: z.string().uuid(),
    maxDailyBudgetCents: z.number().int().nullable(),
    maxTotalSpendCents: z.number().int().nullable(),
    autoPauseOnLimit: z.boolean(),
  }).parse(input))
  .handler(async ({ data, context }): Promise<SaveGuardResult> => {
    const sb = context.supabase;
    const invalid = validateGuardInput({ maxDailyBudgetCents: data.maxDailyBudgetCents, maxTotalSpendCents: data.maxTotalSpendCents });
    if (invalid) return { status: "invalid", message: invalid };
    const { data: canWrite, error: permError } = await sb.rpc("can_write_project", { _project: data.projectId });
    if (permError) return { status: "error", message: "Não foi possível conferir sua permissão agora." };
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { data: camp, error: campError } = await sb.from("campaigns").select("id").eq("id", data.campaignId).eq("project_id", data.projectId).maybeSingle();
    if (campError) return { status: "error", message: "Não foi possível ler a campanha agora." };
    if (!camp) return { status: "invalid", message: "Campanha não encontrada neste projeto." };
    const { error } = await sb.from("campaign_guardrails").upsert({
      project_id: data.projectId,
      campaign_id: data.campaignId,
      max_daily_budget_cents: data.maxDailyBudgetCents,
      max_daily_spend_cents: data.maxDailyBudgetCents,
      max_total_spend_cents: data.maxTotalSpendCents,
      auto_pause_on_limit: data.autoPauseOnLimit,
      auto_scale_enabled: false,
    }, { onConflict: "project_id,campaign_id" });
    if (error) {
      console.error("[budget-guard] save failed", error.message);
      return { status: "error", message: "Não foi possível salvar agora. Nada foi alterado." };
    }
    return { status: "saved" };
  });
