import { createFileRoute } from "@tanstack/react-router";
import { handleNinjaPublicApi } from "@/services/ninja-public-api.server";

export const Route = createFileRoute("/api/v1/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
      POST: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
      OPTIONS: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
    },
  },
});
