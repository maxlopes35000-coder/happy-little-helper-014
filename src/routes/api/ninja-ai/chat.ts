import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ninja-ai/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleNinjaChat } = await import("@/lib/ninja-ai-chat.server");
        return handleNinjaChat(request);
      },
    },
  },
});
