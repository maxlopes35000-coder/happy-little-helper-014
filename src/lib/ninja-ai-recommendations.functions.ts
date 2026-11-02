import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { buildRecommendations, pickApplicable, type Recommendation } from "@/services/ninja-ai-recommendations";

const PAID = new Set(["paid", "approved", "succeeded", "completed"]);

/** Reads the project's rows as the signed-in user (RLS applies) and builds the current cards. */
async function loadRecommendations(sb: SupabaseClient<Database>, projectId: string): Promise<Recommendation[] | null> {
  const [campaigns, guards, products, orders, alerts] = await Promise.all([
    sb.from("campaigns").select("id, name, channel, status, spend_cents, clicks, conversions, daily_budget_cents, data_kind").eq("project_id", projectId).limit(2000),
    sb.from("campaign_guardrails").select("campaign_id").eq("project_id", projectId).limit(2000),
    sb.from("products").select("id, name, status, cost_cents, price_cents, currency").eq("project_id", projectId).limit(1000),
    sb.from("orders").select("status, created_at, data_kind, currency").eq("project_id", projectId).order("created_at", { ascending: false }).limit(3000),
    sb.from("alerts").select("title").eq("project_id", projectId).eq("resolved", false).limit(1000),
  ]);
  if (campaigns.error || guards.error || products.error || orders.error || alerts.error) return null;

  const counts = new Map<string, number>();
  for (const o of orders.data ?? []) {
    const c = String(o.currency ?? "").toUpperCase();
    if (c && PAID.has(String(o.status ?? "").toLowerCase()) && (o.data_kind ?? "OBSERVED") === "OBSERVED") counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const currency = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    ?? (products.data ?? []).map((p) => String(p.currency ?? "").toUpperCase()).find(Boolean)
    ?? null;

  return buildRecommendations({
    campaigns: campaigns.data ?? [],
    guardedCampaignIds: (guards.data ?? []).map((g) => g.campaign_id),
    products: products.data ?? [],
    orders: orders.data ?? [],
    openAlertTitles: (alerts.data ?? []).map((a) => a.title),
    currency,
    now: new Date(),
  });
}

export type RecommendationsResult = { status: "ok"; recommendations: Recommendation[]; canWrite: boolean } | { status: "error"; message: string };

export const listRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<RecommendationsResult> => {
    const recs = await loadRecommendations(context.supabase, data.projectId);
    if (!recs) return { status: "error", message: "Não foi possível ler os dados do projeto agora." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: data.projectId });
    return { status: "ok", recommendations: recs, canWrite: canWrite === true };
  });

export type ApplyResult = { status: "applied"; title: string } | { status: "stale" | "forbidden" | "error"; message: string };

/** Runs one card's action only if it is still recommended right now, the user can edit the project, and logs it. */
export const applyRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ projectId: z.string().uuid(), recommendationId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }): Promise<ApplyResult> => {
    const sb = context.supabase;
    const { data: canWrite, error: permError } = await sb.rpc("can_write_project", { _project: data.projectId });
    if (permError) return { status: "error", message: "Não foi possível conferir sua permissão agora." };
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver. Peça a quem administra para aplicar." };

    const recs = await loadRecommendations(sb, data.projectId);
    if (!recs) return { status: "error", message: "Não foi possível ler os dados do projeto agora." };
    const rec = pickApplicable(recs, data.recommendationId);
    if (!rec) return { status: "stale", message: "Esta recomendação não vale mais ou já foi aplicada. A lista foi atualizada." };

    const a = rec.action;
    const write = a.kind === "set_spend_cap"
      ? await sb.from("campaign_guardrails").insert({ project_id: data.projectId, campaign_id: a.campaignId, max_daily_spend_cents: a.capCents, max_daily_budget_cents: a.capCents, auto_scale_enabled: false })
      : await sb.from("alerts").insert({ project_id: data.projectId, title: a.title, detail: a.detail, severity: a.severity, source: "ninja_ai_recommendation" });
    if (write.error) {
      console.error("[ninja-ai-recommendations] apply failed", write.error.message);
      return { status: "error", message: "Não foi possível aplicar agora. Nada foi alterado." };
    }

    const audit = await sb.from("ninja_ai_audit").insert({
      project_id: data.projectId,
      user_id: context.userId,
      interaction_type: "recommendation_apply",
      provider: "regras",
      tool_name: a.kind,
      tool_allowed: true,
      applied: true,
      suggested_action: rec.title.slice(0, 300),
      response_summary: rec.effect.slice(0, 600),
      source_ids: rec.evidence.map((e) => `${e.label}: ${e.value}`),
    });
    if (audit.error) console.error("[ninja-ai-recommendations] audit insert failed", audit.error.message);
    return { status: "applied", title: rec.title };
  });
