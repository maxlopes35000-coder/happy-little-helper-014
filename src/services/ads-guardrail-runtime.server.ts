import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { decideAdsControl } from "./ads-control-engine";
import { assertProviderOperational, updateRemoteCampaignBudget, updateRemoteCampaignStatus, type AdsChannel } from "./ads-command-runtime.server";

type QueryBuilder = {
  select(columns?: string): QueryBuilder;
  eq(column: string, value: unknown): QueryBuilder;
  gte(column: string, value: unknown): QueryBuilder;
  lt(column: string, value: unknown): QueryBuilder;
  insert(value: unknown): QueryBuilder;
  limit(n: number): QueryBuilder;
  maybeSingle(): Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }>;
  then<TResult = { data: unknown; error: { message?: string } | null }>(
    onfulfilled?: ((value: { data: unknown; error: { message?: string } | null }) => TResult | PromiseLike<TResult>) | null,
  ): PromiseLike<TResult>;
};
type Db = { from(table: string): QueryBuilder };
const db = supabaseAdmin as unknown as Db;

export async function runAdsGuardrails() {
  const { data: guardrails, error } = await db.from("campaign_guardrails").select("*");
  if (error) throw error;
  let evaluated = 0;
  let executed = 0;
  const failures: string[] = [];
  const rows = Array.isArray(guardrails) ? guardrails as Array<Record<string, unknown>> : [];

  for (const guardrail of rows) {
    evaluated += 1;
    try {
      const projectId = String(guardrail.project_id);
      const campaignId = String(guardrail.campaign_id);
      const { data: campaign } = await supabaseAdmin.from("campaigns").select("id, project_id, channel, daily_budget_cents").eq("id", campaignId).eq("project_id", projectId).maybeSingle();
      if (!campaign) continue;
      const { data: identity } = await db.from("campaign_provider_identities").select("provider_campaign_id").eq("project_id", projectId).eq("campaign_id", campaignId).eq("channel", String(campaign.channel).toLowerCase().replace(" ads", "")).maybeSingle();
      if (!identity) continue;
      const today = new Date().toISOString().slice(0, 10);
      const { data: metrics } = await supabaseAdmin.from("daily_metrics").select("spend_cents, revenue_cents").eq("project_id", projectId).eq("campaign_id", campaignId).eq("metric_date", today);
      const { data: lifetimeMetrics } = await supabaseAdmin.from("daily_metrics").select("spend_cents").eq("project_id", projectId).eq("campaign_id", campaignId);
      const metricRows = Array.isArray(metrics) ? metrics as Array<Record<string, unknown>> : [];
      const spendTodayCents = metricRows.reduce((sum, row) => sum + Number(row.spend_cents ?? 0), 0);
      const revenueTodayCents = metricRows.reduce((sum, row) => sum + Number(row.revenue_cents ?? 0), 0);
      const spendTotalCents = (Array.isArray(lifetimeMetrics) ? lifetimeMetrics as Array<Record<string, unknown>> : []).reduce((sum, row) => sum + Number(row.spend_cents ?? 0), 0);
      const roas = spendTodayCents > 0 ? revenueTodayCents / spendTodayCents : null;
      const decision = decideAdsControl({
        spendTodayCents,
        maxDailySpendCents: guardrail.max_daily_spend_cents == null ? null : Number(guardrail.max_daily_spend_cents),
        autoPauseOnLimit: Boolean(guardrail.auto_pause_on_limit),
        autoScaleEnabled: Boolean(guardrail.auto_scale_enabled),
        roas,
        scaleMinRoas: guardrail.scale_min_roas == null ? null : Number(guardrail.scale_min_roas),
        currentDailyBudgetCents: Number(campaign.daily_budget_cents ?? 0),
        minDailyBudgetCents: Number(guardrail.min_daily_budget_cents ?? 100),
        maxDailyBudgetCents: guardrail.max_daily_budget_cents == null ? null : Number(guardrail.max_daily_budget_cents),
        scaleStepPercent: Number(guardrail.scale_step_percent ?? 20),
      });
      if (decision.action === "none") continue;
      if (decision.action === "scale") {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { data: recentScale } = await db.from("ads_control_actions").select("id").eq("campaign_id", campaignId).eq("action", "scale").gte("created_at", since).limit(1);
        if (Array.isArray(recentScale) && recentScale.length > 0) continue;
      }
      const channel = String(campaign.channel).toLowerCase().replace(" ads", "") as AdsChannel;
      const providerCampaignId = String(identity.provider_campaign_id);
      try {
        const readiness = await assertProviderOperational(channel);
        if (decision.action === "pause") {
          await updateRemoteCampaignStatus(channel, providerCampaignId, false);
          await supabaseAdmin.from("campaigns").update({ status: "paused" }).eq("id", campaignId).eq("project_id", projectId);
        } else if (decision.nextDailyBudgetCents) {
          await updateRemoteCampaignBudget(channel, providerCampaignId, decision.nextDailyBudgetCents);
          await supabaseAdmin.from("campaigns").update({ daily_budget_cents: decision.nextDailyBudgetCents }).eq("id", campaignId).eq("project_id", projectId);
        }
        await db.from("ads_control_actions").insert({
          project_id: projectId,
          campaign_id: campaignId,
          channel,
          action: decision.action,
          reason: decision.reason,
          provider_campaign_id: providerCampaignId,
          evidence: { spendTodayCents, spendTotalCents, revenueTodayCents, roas, nextDailyBudgetCents: decision.nextDailyBudgetCents ?? null, providerReadiness: readiness, automated: true },
          status: "executed",
        });
        executed += 1;
      } catch (error) {
        await db.from("ads_control_actions").insert({
          project_id: projectId,
          campaign_id: campaignId,
          channel,
          action: decision.action,
          reason: "provider_mutation_failed",
          provider_campaign_id: providerCampaignId,
          evidence: { spendTodayCents, revenueTodayCents, roas, nextDailyBudgetCents: decision.nextDailyBudgetCents ?? null, error: error instanceof Error ? error.message : "provider_mutation_failed", automated: true },
          status: "failed",
        });
        failures.push(error instanceof Error ? error.message : "provider_mutation_failed");
      }
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "guardrail_execution_failed");
    }
  }
  return { evaluated, executed, failures };
}
