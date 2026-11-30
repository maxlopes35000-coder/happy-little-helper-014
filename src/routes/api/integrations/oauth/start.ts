import { createFileRoute } from "@tanstack/react-router";
import { beginOAuth, type OAuthProviderId } from "@/services/integration-accounts.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SUPPORTED: OAuthProviderId[] = ["meta-ads","google-ads","google-analytics","search-console","google-organic","tiktok-ads","github-code","webflow","klaviyo","canva"];

export const Route = createFileRoute("/api/integrations/oauth/start")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const authorization = request.headers.get("authorization") ?? "";
        const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
        if (!accessToken) return Response.json({ error: "authentication_required" }, { status: 401 });

        const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
        if (error || !data.user) return Response.json({ error: "invalid_session" }, { status: 401 });

        const url = new URL(request.url);
        const projectId = url.searchParams.get("projectId") ?? "";
        const provider = url.searchParams.get("provider") as OAuthProviderId | null;
        if (!projectId || !provider || !SUPPORTED.includes(provider)) {
          return Response.json({ error: "invalid_oauth_request" }, { status: 400 });
        }

        try {
          const redirectUri = new URL("/api/integrations/oauth/callback", url.origin).toString();
          const result = await beginOAuth({ projectId, userId: data.user.id, provider, redirectUri });
          if (url.searchParams.get("mode") === "json") return Response.json({ authorizationUrl: result.authorizationUrl, provider });
          return Response.redirect(result.authorizationUrl, 302);
        } catch (error) {
          const message = error instanceof Error ? error.message : "oauth_start_failed";
          const safe = message.startsWith("oauth_provider_not_configured:")
            ? "oauth_provider_not_configured"
            : message === "integration_management_forbidden" ? message
            : "oauth_start_failed";
          return Response.json({ error: safe }, { status: 400 });
        }
      },
    },
  },
});
