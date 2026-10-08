import { createFileRoute } from "@tanstack/react-router";
import { completeOAuth } from "@/services/integration-accounts.server";

export const Route = createFileRoute("/api/integrations/oauth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const state = url.searchParams.get("state") ?? "";
        const code = url.searchParams.get("code") ?? "";
        const oauthError = url.searchParams.get("error");
        if (!state) return Response.json({ error: "oauth_state_missing" }, { status: 400 });
        if (oauthError) return Response.redirect(new URL("/integrations?oauth=cancelled", url.origin), 302);
        if (!code) return Response.json({ error: "oauth_code_missing" }, { status: 400 });

        try {
          await completeOAuth({ state, code });
          return Response.redirect(new URL("/integrations?oauth=success", url.origin), 302);
        } catch (error) {
          const message = error instanceof Error ? error.message : "oauth_callback_failed";
          console.error("[integration-oauth] callback failed", { code: message.split(":")[0] });
          const safeCode = message.startsWith("oauth_provider_not_configured:") ? "provider_not_configured" : message === "integration_management_forbidden" ? "forbidden" : "callback_failed";
          return Response.redirect(new URL(`/integrations?oauth=error&code=${encodeURIComponent(safeCode)}`, url.origin), 302);
        }
      },
    },
  },
});
