import { createFileRoute } from "@tanstack/react-router";
import { CommandEntry } from "@/components/entry/CommandEntry";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NINJA PROMAX — Entrar no centro de comando" },
      { name: "description", content: "Radar de mercado, Biblioteca de anúncios, Ninja AI e trava de risco, num só comando." },
      { property: "og:title", content: "NINJA PROMAX — Chega de decidir no escuro" },
      { property: "og:description", content: "Radar de mercado, Biblioteca de anúncios, Ninja AI e trava de risco, num só comando." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CommandEntry checkSession />,
});
