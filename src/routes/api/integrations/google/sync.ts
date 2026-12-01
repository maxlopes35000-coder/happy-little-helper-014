import { createFileRoute } from "@tanstack/react-router";
import { googleSyncInput } from "@/services/google-sync-input";
import { GoogleReadError } from "@/services/google-read-http.server";
import {
  listGoogleAdsAccessibleCustomers,
  runGoogleAdsCampaignReport,
} from "@/services/google-ads.server";
import {
  runGoogleAnalyticsReport,
  runSearchConsoleReport,
} from "@/services/google-analytics-search-console.server";
import { listMetaAdAccounts, runMetaAdsCampaignReport } from "@/services/meta-ads.server";
import { listTikTokAdvertisers, runTikTokAdsCampaignReport } from "@/services/tiktok-ads.server";

export const Route = createFileRoute("/api/integrations/google/sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authorization = request.headers.get("authorization") ?? "";
        const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
        if (!token) return Response.json({ error: "authentication_required" }, { status: 401 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !auth.user) return Response.json({ error: "invalid_session" }, { status: 401 });

        const parsed = googleSyncInput.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "invalid_sync_request" }, { status: 400 });
        }
        const body = parsed.data;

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
              ...(body.pageToken === undefined ? {} : { pageToken: body.pageToken }),
            }));
          }

          if (body.provider === "google-analytics") {
            return Response.json(await runGoogleAnalyticsReport({
              connectionId: body.connectionId,
              projectId: body.projectId,
              userId: auth.user.id,
              ...(body.propertyId === undefined ? {} : { propertyId: body.propertyId }),
              ...(body.discover === undefined ? {} : { discover: body.discover }),
              ...(body.days === undefined ? {} : { days: body.days }),
            }));
          }

          return Response.json(await runSearchConsoleReport({
            connectionId: body.connectionId,
            projectId: body.projectId,
            userId: auth.user.id,
            ...(body.siteUrl === undefined ? {} : { siteUrl: body.siteUrl }),
            ...(body.targetUrl === undefined ? {} : { targetUrl: body.targetUrl }),
            ...(body.discover === undefined ? {} : { discover: body.discover }),
            ...(body.startRow === undefined ? {} : { startRow: body.startRow }),
            ...(body.days === undefined ? {} : { days: body.days }),
          }));
        } catch (error) {
          // No writes here: connection ownership/provider may have failed validation.
          const providerStatus = error instanceof GoogleReadError ? error.status : null;
          const retryAfter = error instanceof GoogleReadError ? error.retryAfterSeconds : null;
          return Response.json({
            error: "integration_sync_failed",
            providerStatus,
            retryAfterSeconds: retryAfter,
            message: "Não foi possível validar ou consultar a conexão. Confira a autorização e a configuração do provedor.",
          }, { status: providerStatus === 429 ? 429 : 502, headers: { "Cache-Control": "no-store", ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) } });
        }
      },
    },
  },
});
