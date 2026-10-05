import { createFileRoute } from "@tanstack/react-router";
import { handleNinjaPublicApi } from "@/services/ninja-public-api.server";
import { handleNinjaWebhook } from "@/services/ninja-webhook.server";

function route(request: Request, splat: string) {
  const match = splat.match(/^webhooks\/([^/]+)$/);
  if (match) return handleNinjaWebhook(request, match?.[1] ?? "");
  return handleNinjaPublicApi(request, splat);
}

export const Route = createFileRoute("/api/v1/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => route(request, params._splat ?? ""),
      POST: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
      OPTIONS: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
    },
  },
});
