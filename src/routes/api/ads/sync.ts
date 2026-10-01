import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { syncCampaignProviders } from "@/services/campaign-data-provider";
import { createConfiguredAdsProviders } from "@/services/ads-command-runtime.server";
import { unifyCampaignMetricSnapshots } from "@/services/ads-metrics-unification";

type QueryBuilder = {
  select(columns?: string): QueryBuilder;
  eq(column: string, value: unknown): QueryBuilder;
  gte(column: string, value: unknown): QueryBuilder;
  maybeSingle(): Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }>;
  insert(value: unknown): QueryBuilder;
  upsert(value: unknown, options?: { onConflict?: string; ignoreDuplicates?: boolean }): QueryBuilder;
  then<TResult = { data: unknown; error: { message?: string } | null }>(
    onfulfilled?: ((value: { data: unknown; error: { message?: string } | null }) => TResult | PromiseLike<TResult>) | null,
  ): PromiseLike<TResult>;
};

type Db = { from(table: string): QueryBuilder };
const db = supabaseAdmin as unknown as Db;

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const authorization = request.headers.get("authorization") ?? "";
    const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!accessToken) return Response.json({ error: "authentication_required" }, { status: 401 });
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    if (authError || !authData.user) return Response.json({ error: "invalid_session" }, { status: 401 });

    const body = (await request.json()) as { projectId?: string; since?: string };
    const projectId = body.projectId?.trim();
    if (!projectId) return Response.json({ error: "project_required" }, { status: 400 });
    const { data: project } = await supabaseAdmin.from("projects").select("id, organization_id").eq("id", projectId).maybeSingle();
    if (!project) return Response.json({ error: "project_not_found" }, { status: 404 });
    const { data: membership } = await supabaseAdmin.from("organization_members").select("id").eq("organization_id", project.organization_id).eq("user_id", authData.user.id).maybeSingle();
    if (!membership) return Response.json({ error: "project_access_denied" }, { status: 403 });

    const providers = createConfiguredAdsProviders();
    if (!providers.length) return Response.json({ error: "ads_providers_not_configured", providers: [] }, { status: 409 });
    const since = body.since ? new Date(body.since) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(since.getTime())) return Response.json({ error: "since_invalid" }, { status: 422 });

    const synced = await syncCampaignProviders(providers, since);
    const providerChannels = [...new Set(synced.snapshots.map((snapshot) => snapshot.channel))];
    const mappingsByKey = new Map<string, string>();
    for (const channel of providerChannels) {
      const { data: mappings } = await db.from("campaign_provider_identities").select("campaign_id, channel, provider_campaign_id").eq("project_id", projectId).eq("channel", channel);
      for (const row of Array.isArray(mappings) ? mappings as Array<Record<string, unknown>> : []) {
        mappingsByKey.set(`${String(row.channel)}:${String(row.provider_campaign_id)}`, String(row.campaign_id));
      }
    }

    const persisted: string[] = [];
    const skipped: Array<{ channel: string; providerCampaignId?: string; reason: string }> = [];
    for (const snapshot of synced.snapshots) {
      const providerCampaignId = snapshot.providerCampaignId ?? snapshot.campaignId;
      const localCampaignId = mappingsByKey.get(`${snapshot.channel}:${providerCampaignId}`);
      if (!localCampaignId) {
        skipped.push({ channel: snapshot.channel, providerCampaignId, reason: "campaign_identity_not_mapped" });
        continue;
      }
      const metricDate = snapshot.observedAt.slice(0, 10);
      const { error } = await db.from("daily_metrics").upsert({
        project_id: projectId,
        campaign_id: localCampaignId,
        channel: snapshot.channel,
        metric_date: metricDate,
        provider_campaign_id: providerCampaignId,
        spend_cents: snapshot.spendCents,
        impressions: snapshot.impressions,
        clicks: snapshot.clicks,
        conversions: snapshot.conversions,
        revenue_cents: snapshot.revenueCents ?? null,
        source_observed_at: snapshot.observedAt,
      }, { onConflict: "project_id,channel,provider_campaign_id,metric_date" });
      if (error) skipped.push({ channel: snapshot.channel, providerCampaignId, reason: error.message ?? "metric_persist_failed" });
      else persisted.push(`${snapshot.channel}:${providerCampaignId}:${metricDate}`);
    }

    const unifiedMetrics = unifyCampaignMetricSnapshots(synced.snapshots);

    return Response.json({
      ok: true,
      evidenceStatus: "observed",
      source: providers.map((provider) => provider.channel),
      syncedSnapshots: synced.snapshots.length,
      persisted: persisted.length,
      skipped,
      failures: synced.failures,
      rejectedSnapshots: synced.rejectedSnapshots,
      providerHealth: synced.providerHealth,
      lastObservedAt: synced.lastObservedAt,
      unifiedMetrics,
    });
  } catch (error) {
    console.error("[NinjaAdsSync] failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "ads_sync_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/ads/sync")({
  server: { handlers: { POST: handler } },
});
