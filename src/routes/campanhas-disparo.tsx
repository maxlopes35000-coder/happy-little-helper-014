import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { contentHead } from "@/lib/content-head";
import { DispatchCenter } from "@/features/dispatch/DispatchCenter";
import { DisparadoraNinja } from "@/features/disparadora/DisparadoraNinja";

export const Route = createFileRoute("/campanhas-disparo")({
  head: () =>
    contentHead(
      "Disparo de campanha",
      "Crie campanhas e dispare pelos canais oficiais: WhatsApp, Telegram, e-mail, Meta Ads e Google Ads.",
    ),
  component: DispatchPage,
});

function DispatchPage() {
  const [tab, setTab] = useState("canais");

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <PageHeader
          eyebrow="Campanhas"
          title="Central de disparo"
          description="Uma campanha, vários canais. WhatsApp e e-mail vão para contatos com opt-in; grupos de terceiros saem como link manual, porque as plataformas não expõem API de postagem neles."
        />
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4 h-auto max-w-full flex-wrap">
            <TabsTrigger value="canais">Disparo de campanha</TabsTrigger>
            <TabsTrigger value="disparadora">Sessão Disparadora Ninja</TabsTrigger>
          </TabsList>
          <TabsContent value="canais">
            <DispatchCenter />
          </TabsContent>
          <TabsContent value="disparadora">
            <DisparadoraNinja />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
