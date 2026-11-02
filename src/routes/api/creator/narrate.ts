import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/creator/narrate")({
  server: { handlers: { POST: async ({ request }) => (await import("@/lib/creator-ai.server")).handleNarrate(request) } },
});
