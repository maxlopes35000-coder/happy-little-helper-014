import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { contentHead } from "@/lib/content-head";
import { DispatchCenter } from "@/features/dispatch/DispatchCenter";

export const Route = createFileRoute("/campanhas-disparo")({
  head: () =>
    contentHead(
      "Disparo de campanha",
      "Crie campanhas e dispare pelos canais oficiais: WhatsApp, Telegram, e-mail, Meta Ads e Google Ads.",
    ),
  component: DispatchPage,
});

function DispatchPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <PageHeader
          eyebrow="Campanhas"
          title="Central de disparo"
          description="Uma campanha, vários canais. WhatsApp e e-mail vão para contatos com opt-in; grupos de terceiros saem como link manual, porque as plataformas não expõem API de postagem neles."
        />
        <DispatchCenter />
      </div>
    </AppShell>
  );
}
