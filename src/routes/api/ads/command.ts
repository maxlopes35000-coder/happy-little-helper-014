import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { decideAdsControl } from "@/services/ads-control-engine";
import { assertSafeExternalCreate, channelFromStoredValue, normalizeOptimizationPolicy, normalizeAdsObjective } from "@/services/ads-command-core.server";
import { assertProviderOperational, createRemoteCampaign, updateRemoteCampaignBudget, updateRemoteCampaignStatus, type AdsChannel } from "@/services/ads-command-runtime.server";
import { completeNinjaAction, hashActionBody, reserveNinjaAction } from "@/services/ninja-action-idempotency.server";

type QueryBuilder = {
  select(columns?: string): QueryBuilder;
  eq(column: string, value: unknown): QueryBuilder;
  gte(column: string, value: unknown): QueryBuilder;
  lt(column: string, value: unknown): QueryBuilder;
  order(column: string, options?: { ascending?: boolean }): QueryBuilder;
  limit(value: number): QueryBuilder;
  maybeSingle(): Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }>;
  insert(value: unknown): QueryBuilder;
  update(value: unknown): QueryBuilder;
  delete(): QueryBuilder;
  then<TResult = { data: unknown; error: { message?: string } | null }>(
    onfulfilled?: ((value: { data: unknown; error: { message?: string } | null }) => TResult | PromiseLike<TResult>) | null,
  ): PromiseLike<TResult>;
};

type Db = { from(table: string): QueryBuilder };
const db = supabaseAdmin as unknown as Db;

type Body =
  | { action: "create"; projectId: string; name: string; channel: AdsChannel; dailyBudgetCents: number; objective?: string; landingPageUrl?: string; keywords?: string[]; headlines?: string[]; descriptions?: string[] }
  | { action: "control"; projectId: string; campaignId: string; confirm?: boolean }
  | { action: "set_guardrail"; projectId: string; campaignId: string; maxDailySpendCents?: number | null; maxTotalSpendCents?: number | null; autoPauseOnLimit?: boolean; autoScaleEnabled?: boolean; scaleMinRoas?: number | null; scaleStepPercent?: number; minDailyBudgetCents?: number; maxDailyBudgetCents?: number | null };

async function authProject(request: Request, projectId: string) {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!accessToken) throw new Response("authentication_required", { status: 401 });
  const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
  if (authError || !authData.user) throw new Response("invalid_session", { status: 401 });
  const { data: project } = await supabaseAdmin.from("projects").select("id, organization_id").eq("id", projectId).maybeSingle();
  if (!project) throw new Response("project_not_found", { status: 404 });
  const { data: membership } = await supabaseAdmin.from("organization_members").select("id, role").eq("organization_id", project.organization_id).eq("user_id", authData.user.id).maybeSingle();
  if (!membership) throw new Response("project_access_denied", { status: 403 });
  return { userId: authData.user.id, organizationId: project.organization_id, role: String(membership.role) };
}

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const body = (await request.json()) as Body;
    const actor = await authProject(request, body.projectId);

    if (body.action === "create") {
      try { assertSafeExternalCreate(body); } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "campaign_fields_invalid" }, { status: 422 }); }
      const command = assertSafeExternalCreate(body);
      const idempotencyKey = request.headers.get("idempotency-key")?.trim();
      if (!idempotencyKey) return Response.json({ error: "idempotency_key_required" }, { status: 400 });
      const idem = await reserveNinjaAction({
        projectId: body.projectId,
        actionType: "ads.campaign.create",
        idempotencyKey,
        requestHash: hashActionBody(body),
      });
      if (idem.state === "conflict") return Response.json({ error: "idempotency_conflict" }, { status: 409 });
      if (idem.state === "processing") return Response.json({ error: "action_already_processing" }, { status: 409 });
      if (idem.state === "replay") return Response.json(idem.response, { status: idem.status ?? 200 });
      await assertProviderOperational(body.channel);
      const remote = await createRemoteCampaign({ ...body, objective: normalizeAdsObjective(command.objective) });
      const { data: local, error: localError } = await supabaseAdmin.from("campaigns").insert({
        project_id: body.projectId,
        name: command.name.trim(),
        channel: body.channel,
        status: "paused",
        daily_budget_cents: body.dailyBudgetCents,
        data_kind: "OBSERVED",
      }).select("id").single();
      if (localError || !local) {
        await updateRemoteCampaignStatus(body.channel, remote.providerCampaignId, false).catch(() => undefined);
        throw localError ?? new Error("campaign_local_create_failed");
      }
      const { error: identityError } = await db.from("campaign_provider_identities").insert({
        project_id: body.projectId,
        campaign_id: local.id,
        channel: body.channel,
        provider_campaign_id: remote.providerCampaignId,
      });
      if (identityError) {
        await supabaseAdmin.from("campaigns").delete().eq("id", local.id);
        await updateRemoteCampaignStatus(body.channel, remote.providerCampaignId, false).catch(() => undefined);
        await db.from("ads_control_actions").insert({
          project_id: body.projectId,
          campaign_id: null,
          channel: body.channel,
          action: "create",
          reason: "local_identity_persistence_failed",
          provider_campaign_id: remote.providerCampaignId,
          evidence: { providerCampaignId: remote.providerCampaignId, rollbackRequested: true },
          status: "rollback_requested",
        });
        throw new Error(identityError.message ?? "campaign_identity_create_failed");
      }
      const responseBody = { ok: true, campaignId: local.id, providerCampaignId: remote.providerCampaignId, channel: body.channel, status: "paused" };
      await completeNinjaAction({
        projectId: body.projectId,
        actionType: "ads.campaign.create",
        idempotencyKey: request.headers.get("idempotency-key")!.trim(),
        status: 200,
        response: responseBody,
        resourceId: String(local.id),
      });
      await db.from("ads_control_actions").insert({
        project_id: body.projectId,
        campaign_id: local.id,
        channel: body.channel,
        action: "create",
        reason: "campaign_created_paused",
        provider_campaign_id: remote.providerCampaignId,
        evidence: {
          providerCampaignId: remote.providerCampaignId,
          dailyBudgetCents: body.dailyBudgetCents,
          objective: command.objective,
          status: "paused",
        },
        status: "executed",
      });
      return Response.json(responseBody);
    }

    if (body.action === "set_guardrail") {
      if (!["Owner", "Admin", "Manager"].includes(actor.role)) return Response.json({ error: "forbidden" }, { status: 403 });
      try {
        normalizeOptimizationPolicy({
          autoPauseOnDailyLimit: body.autoPauseOnLimit ?? true,
          autoPauseOnTotalLimit: true,
          autoScaleEnabled: body.autoScaleEnabled ?? false,
          scaleMinRoas: body.scaleMinRoas ?? null,
          scaleStepPercent: body.scaleStepPercent ?? 20,
          minDailyBudgetCents: body.minDailyBudgetCents ?? 100,
          maxDailyBudgetCents: body.maxDailyBudgetCents ?? null,
          maxTotalSpendCents: body.maxTotalSpendCents ?? body.maxDailySpendCents ?? null,
          maxScaleEventsPerDay: 1,
        });
      } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "guardrail_policy_invalid" }, { status: 422 }); }
      if (body.maxDailySpendCents != null && body.maxDailySpendCents < 0) return Response.json({ error: "max_daily_spend_invalid" }, { status: 422 });
      await db.from("campaign_guardrails").delete().eq("project_id", body.projectId).eq("campaign_id", body.campaignId);
      const { data, error } = await db.from("campaign_guardrails").insert({
        project_id: body.projectId,
        campaign_id: body.campaignId,
        max_daily_spend_cents: body.maxDailySpendCents ?? null,
        max_total_spend_cents: body.maxTotalSpendCents ?? null,
        auto_pause_on_limit: body.autoPauseOnLimit ?? true,
        auto_scale_enabled: body.autoScaleEnabled ?? false,
        scale_min_roas: body.scaleMinRoas ?? null,
        scale_step_percent: body.scaleStepPercent ?? 20,
        min_daily_budget_cents: body.minDailyBudgetCents ?? 100,
        max_daily_budget_cents: body.maxDailyBudgetCents ?? null,
      });
      if (error) throw error;
      return Response.json({ ok: true, data });
    }

    const { data: campaign } = await supabaseAdmin.from("campaigns").select("id, project_id, channel, daily_budget_cents, spend_cents").eq("id", body.campaignId).eq("project_id", body.projectId).maybeSingle();
    if (!campaign) return Response.json({ error: "campaign_not_found" }, { status: 404 });
    const { data: guardrail } = await db.from("campaign_guardrails").select("*").eq("project_id", body.projectId).eq("campaign_id", body.campaignId).maybeSingle();
    if (!guardrail) return Response.json({ error: "guardrail_not_configured" }, { status: 409 });
    let normalizedChannel: AdsChannel;
    try { normalizedChannel = channelFromStoredValue(campaign.channel); } catch { return Response.json({ error: "campaign_channel_invalid" }, { status: 422 }); }
    const { data: identity } = await db.from("campaign_provider_identities").select("provider_campaign_id").eq("project_id", body.projectId).eq("campaign_id", body.campaignId).eq("channel", normalizedChannel).maybeSingle();
    if (!identity) return Response.json({ error: "provider_identity_not_connected" }, { status: 409 });

    const now = new Date();
    const dayStart = new Date(now); dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart); dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    const { data: metrics } = await supabaseAdmin.from("daily_metrics").select("spend_cents, revenue_cents, metric_date").eq("project_id", body.projectId).eq("campaign_id", body.campaignId).gte("metric_date", dayStart.toISOString().slice(0, 10)).lt("metric_date", dayEnd.toISOString().slice(0, 10));
    const rows = Array.isArray(metrics) ? metrics as Array<Record<string, unknown>> : [];
    const spendTodayCents = rows.reduce((sum, row) => sum + Number(row.spend_cents ?? 0), 0);
    const revenueTodayCents = rows.reduce((sum, row) => sum + Number(row.revenue_cents ?? 0), 0);
    const roas = spendTodayCents > 0 ? revenueTodayCents / spendTodayCents : null;

    const { data: lifetimeMetrics } = await supabaseAdmin.from("daily_metrics").select("spend_cents").eq("project_id", body.projectId).eq("campaign_id", body.campaignId);
    const lifetimeRows = Array.isArray(lifetimeMetrics) ? lifetimeMetrics as Array<Record<string, unknown>> : [];
    const spendTotalCents = lifetimeRows.reduce((sum, row) => sum + Number(row.spend_cents ?? 0), 0);

    const scaleDayStart = new Date(now);
    scaleDayStart.setUTCHours(0, 0, 0, 0);
    const { data: scaleActions } = await db
      .from("ads_control_actions")
      .select("id")
      .eq("project_id", body.projectId)
      .eq("campaign_id", body.campaignId)
      .eq("action", "scale")
      .gte("created_at", scaleDayStart.toISOString())
      .limit(1);
    const scaleEventsToday = Array.isArray(scaleActions) ? scaleActions.length : 0;

    const decision = decideAdsControl({
      spendTodayCents,
      maxTotalSpendCents: guardrail.max_total_spend_cents == null ? null : Number(guardrail.max_total_spend_cents),
      spendTotalCents,
      maxDailySpendCents: Number(guardrail.max_daily_spend_cents ?? 0) || null,
      autoPauseOnLimit: Boolean(guardrail.auto_pause_on_limit),
      autoScaleEnabled: Boolean(guardrail.auto_scale_enabled) && scaleEventsToday < 1,
      roas,
      scaleMinRoas: guardrail.scale_min_roas == null ? null : Number(guardrail.scale_min_roas),
      currentDailyBudgetCents: Number(campaign.daily_budget_cents ?? 0),
      minDailyBudgetCents: Number(guardrail.min_daily_budget_cents ?? 100),
      maxDailyBudgetCents: guardrail.max_daily_budget_cents == null ? null : Number(guardrail.max_daily_budget_cents),
      scaleStepPercent: Number(guardrail.scale_step_percent ?? 20),
    });

    if (decision.action === "none") return Response.json({ ok: true, decision, spendTodayCents, spendTotalCents, roas, scaleEventsToday });
    if (body.confirm !== true) return Response.json({ ok: true, decision, spendTodayCents, spendTotalCents, roas, scaleEventsToday, requiresConfirmation: true, source: "OBSERVADO" });

    const channel = normalizedChannel;
    const providerCampaignId = String(identity.provider_campaign_id);
    let readiness: Awaited<ReturnType<typeof assertProviderOperational>>;
    try {
      readiness = await assertProviderOperational(channel);
    } catch (error) {
      await db.from("ads_control_actions").insert({
        project_id: body.projectId,
        campaign_id: body.campaignId,
        channel,
        action: decision.action,
        reason: "provider_readiness_failed",
        provider_campaign_id: providerCampaignId,
        evidence: { spendTodayCents, spendTotalCents, revenueTodayCents, roas, error: error instanceof Error ? error.message : "provider_readiness_failed", actorUserId: actor.userId },
        status: "blocked",
      });
      return Response.json({ ok: false, decision, error: error instanceof Error ? error.message : "provider_readiness_failed", source: "OBSERVADO" }, { status: 409 });
    }
    if (decision.action === "pause") {
      await updateRemoteCampaignStatus(channel, providerCampaignId, false);
      await supabaseAdmin.from("campaigns").update({ status: "paused" }).eq("id", body.campaignId).eq("project_id", body.projectId);
    } else if (decision.nextDailyBudgetCents) {
      await updateRemoteCampaignBudget(channel, providerCampaignId, decision.nextDailyBudgetCents);
      await supabaseAdmin.from("campaigns").update({ daily_budget_cents: decision.nextDailyBudgetCents }).eq("id", body.campaignId).eq("project_id", body.projectId);
    }

    await db.from("ads_control_actions").insert({
      project_id: body.projectId,
      campaign_id: body.campaignId,
      channel,
      action: decision.action,
      reason: decision.reason,
      provider_campaign_id: providerCampaignId,
      evidence: { spendTodayCents, spendTotalCents, revenueTodayCents, roas, previousDailyBudgetCents: Number(campaign.daily_budget_cents ?? 0), nextDailyBudgetCents: decision.nextDailyBudgetCents ?? null, providerReadiness: readiness, actorUserId: actor.userId },
      status: "executed",
    });

    return Response.json({ ok: true, decision, spendTodayCents, roas });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[NinjaAdsCommand] failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "ads_command_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/ads/command")({
  server: { handlers: { POST: handler } },
});
