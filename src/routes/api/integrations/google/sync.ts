import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  listGoogleAdsAccessibleCustomers,
  runGoogleAdsCampaignReport,
} from "@/services/google-ads.server";
import {
  runGoogleAnalyticsReport,
  runSearchConsoleReport,
} from "@/services/google-analytics-search-console.server";
import { markIntegrationSyncResult } from "@/services/integration-accounts.server";
import { listMetaAdAccounts, runMetaAdsCampaignReport } from "@/services/meta-ads.server";
import { listTikTokAdvertisers, runTikTokAdsCampaignReport } from "@/services/tiktok-ads.server";

type Body =
  | { provider: "google-ads"; connectionId: string; projectId: string; customerId?: string; loginCustomerId?: string; days?: number; discover?: boolean }
  | { provider: "google-analytics"; connectionId: string; projectId: string; propertyId: string; days?: number }
  | { provider: "meta-ads"; connectionId: string; projectId: string; adAccountId?: string; days?: number; discover?: boolean }
  | { provider: "tiktok-ads"; connectionId: string; projectId: string; advertiserId?: string; days?: number; discover?: boolean }
  | { provider: "search-console"; connectionId: string; projectId: string; siteUrl: string; days?: number };

export const Route = createFileRoute("/api/integrations/google/sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authorization = request.headers.get("authorization") ?? "";
        const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
        if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });

        const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });

        const body = await request.json().catch(() => null) as Body | null;
        if (!body?.provider || !body.connectionId || !body.projectId) {
          return Response.json({ error: "invalid_sync_request" }, { status: 400 });
        }

        const { data: project, error: projectError } = await supabaseAdmin
          .from("projects")
          .select("organization_id")
          .eq("id", body.projectId)
          .maybeSingle();
        if (projectError || !project) return Response.json({ error: "project_not_found" }, { status: 404 });

        const { data: membership, error: membershipError } = await supabaseAdmin
          .from("organization_members")
          .select("role")
          .eq("organization_id", project.organization_id)
          .eq("user_id", auth.user.id)
          .maybeSingle();
        if (membershipError || !membership || !["Owner", "Admin", "Manager"].includes(String(membership.role))) {
          return Response.json({ error: "integration_sync_forbidden" }, { status: 403 });
        }

        try {
          if (body.provider === "meta-ads") {
            if (body.discover) {
              return Response.json(await listMetaAdAccounts({
                connectionId: body.connectionId, projectId: body.projectId, userId: auth.user.id,
              }));
            }
            if (!body.adAccountId) return Response.json({ error: "ad_account_id_required" }, { status: 400 });
            return Response.json(await runMetaAdsCampaignReport({
              connectionId: body.connectionId, projectId: body.projectId, userId: auth.user.id,
              adAccountId: body.adAccountId, ...(body.days === undefined ? {} : { days: body.days }),
            }));
          }

          if (body.provider === "tiktok-ads") {
            if (body.discover) {
              return Response.json(await listTikTokAdvertisers({
                connectionId: body.connectionId, projectId: body.projectId, userId: auth.user.id,
              }));
            }
            if (!body.advertiserId) return Response.json({ error: "advertiser_id_required" }, { status: 400 });
            return Response.json(await runTikTokAdsCampaignReport({
              connectionId: body.connectionId, projectId: body.projectId, userId: auth.user.id,
              advertiserId: body.advertiserId, ...(body.days === undefined ? {} : { days: body.days }),
            }));
          }

          if (body.provider === "google-ads") {
            const loginCustomerId = body.loginCustomerId ?? process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID;
            if (body.discover) {
              return Response.json(await listGoogleAdsAccessibleCustomers({
                connectionId: body.connectionId,
                projectId: body.projectId,
                userId: auth.user.id,
                ...(loginCustomerId === undefined ? {} : { loginCustomerId }),
              }));
            }
            if (!body.customerId) return Response.json({ error: "customer_id_required" }, { status: 400 });
            return Response.json(await runGoogleAdsCampaignReport({
              connectionId: body.connectionId,
              projectId: body.projectId,
              userId: auth.user.id,
              customerId: body.customerId,
              ...(loginCustomerId === undefined ? {} : { loginCustomerId }),
              ...(body.days === undefined ? {} : { days: body.days }),
            }));
          }

          if (body.provider === "google-analytics") {
            if (!body.propertyId) return Response.json({ error: "property_id_required" }, { status: 400 });
            return Response.json(await runGoogleAnalyticsReport({
              connectionId: body.connectionId,
              projectId: body.projectId,
              userId: auth.user.id,
              propertyId: body.propertyId,
              ...(body.days === undefined ? {} : { days: body.days }),
            }));
          }

          if (!body.siteUrl) return Response.json({ error: "site_url_required" }, { status: 400 });
          return Response.json(await runSearchConsoleReport({
            connectionId: body.connectionId,
            projectId: body.projectId,
            userId: auth.user.id,
            siteUrl: body.siteUrl,
            ...(body.days === undefined ? {} : { days: body.days }),
          }));
        } catch (error) {
          await markIntegrationSyncResult({
            connectionId: body.connectionId,
            ok: false,
            error: error instanceof Error ? error.message : "sync_failed",
          }).catch(() => undefined);
          return Response.json({
            error: "integration_sync_failed",
            message: error instanceof Error ? error.message : "sync_failed",
          }, { status: 502 });
        }
      },
    },
  },
});
