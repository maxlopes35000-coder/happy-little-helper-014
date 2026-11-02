import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/creator/scene")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/creator-ai.server")).handleSceneCreate(request),
      GET: async ({ request }) => (await import("@/lib/creator-ai.server")).handleScenePoll(request),
    },
  },
});
