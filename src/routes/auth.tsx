import { createFileRoute } from "@tanstack/react-router";
import { CommandEntry } from "@/components/entry/CommandEntry";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — NINJA PROMAX" },
      { name: "description", content: "Acesse o seu command center de negócios digitais NINJA PROMAX." },
      { property: "og:title", content: "Entrar — NINJA PROMAX" },
      { property: "og:description", content: "Acesse o seu command center de negócios digitais NINJA PROMAX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  return <CommandEntry />;
}
