import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CreditCard, ExternalLink, RotateCw } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ZypherBalancePanel } from "../components/integrations/ZypherBalancePanel";
import { WebhookPanel } from "../components/integrations/WebhookPanel";
import { useCurrentProject } from "../lib/ninja-data";

const TITLE = "Plataformas gateway — NINJA PROMAX";
const DESCRIPTION = "As plataformas onde você vende seus infoprodutos, abertas dentro do NINJA PROMAX.";

const PLATAFORMAS = [{ id: "zypher", nome: "Zypher", url: "https://zypher.lat/overview" }];

export const Route = createFileRoute("/plataformas-gateway")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: GatewaysPage,
});

function GatewaysPage() {
  const [recarga, setRecarga] = useState(0);
  const projectId = useCurrentProject().data?.projectId;
  return (
    <AppShell>
      <PageHeader eyebrow="PLATAFORMAS GATEWAY" title="Plataformas gateway" description="Suas plataformas de venda num lugar só. Novas plataformas entram aqui como novos blocos." />
      {PLATAFORMAS.map((p) => (
        <section key={p.id} className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">{p.nome}</h2>
              <span className="text-xs rounded border border-border px-2 py-0.5 text-muted-foreground">Plataforma externa</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRecarga((n) => n + 1)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
                <RotateCw className="h-4 w-4" /> Recarregar
              </button>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
                <ExternalLink className="h-4 w-4" /> Abrir em nova aba
              </a>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            O login é guardado pelo próprio {p.nome}. Se o navegador não mantiver você conectada aqui dentro, use "Abrir em nova aba" e marque "lembrar de mim" lá.
          </p>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Vendas da {p.nome} no NINJA</h3>
            <p className="text-xs text-muted-foreground">Cada venda confirmada na {p.nome} chega aqui na hora, com a assinatura conferida. Saques e transferências nunca são feitos por aqui.</p>
            <WebhookPanel projectId={projectId} provider="zypher" />
          </div>
          {p.id === "zypher" && <ZypherBalancePanel />}
          <iframe key={recarga} src={p.url} title={p.nome} className="h-[80vh] w-full rounded border border-border bg-background" />
        </section>
      ))}
    </AppShell>
  );
}
