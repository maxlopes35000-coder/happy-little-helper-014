import { createFileRoute } from "@tanstack/react-router";
import { createConfiguredAdsProviders, providerEnvStatus } from "@/services/ads-command-runtime.server";
import { assessMetaAdsReadiness, checkCampaignProviderReadiness } from "@/services/campaign-data-provider";

async function handler({ request }: { request: Request }) {
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  try {
    const providers = createConfiguredAdsProviders();
    const readiness = await checkCampaignProviderReadiness(providers);
    const byChannel = Object.fromEntries(readiness.map((item) => [item.channel, item]));\n    if (!byChannel.meta) {\n      byChannel.meta = assessMetaAdsReadiness({\n        accessTokenConfigured: Boolean(process.env.NINJA_META_ACCESS_TOKEN),\n        adAccountIdConfigured: Boolean(process.env.NINJA_META_AD_ACCOUNT_ID),\n      });\n    }
    return Response.json({ evidenceStatus: "observed", configured: providerEnvStatus(), readiness: byChannel });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "ads_status_failed" }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/ads/status")({
  server: { handlers: { GET: handler } },
});
