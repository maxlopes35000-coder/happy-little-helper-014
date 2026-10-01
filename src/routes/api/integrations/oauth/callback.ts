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
        if (oauthError) return new Response("Autorização cancelada ou recusada.", { status: 400 });
        if (!code) return Response.json({ error: "oauth_code_missing" }, { status: 400 });

        try {
          await completeOAuth({ state, code });
          return Response.redirect(new URL("/integrations?oauth=success", url.origin), 302);
        } catch (error) {
          const message = error instanceof Error ? error.message : "oauth_callback_failed";
          console.error("[integration-oauth] callback failed", { code: message.split(":")[0] });
          return new Response("Não foi possível concluir a conexão. Nenhum token foi exposto.", { status: 400 });
        }
      },
    },
  },
});
