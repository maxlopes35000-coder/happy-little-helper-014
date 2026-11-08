import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppWindow, CreditCard, ExternalLink, PanelTop, RotateCw, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ZypherBalancePanel } from "../components/integrations/ZypherBalancePanel";
import { WebhookPanel } from "../components/integrations/WebhookPanel";
import { useCurrentProject } from "../lib/ninja-data";

const TITLE = "Plataformas gateway — NINJA PROMAX";
const DESCRIPTION = "As plataformas onde você vende seus infoprodutos, abertas dentro do NINJA PROMAX.";

const PLATAFORMAS = [{ id: "zypher", nome: "Zypher", url: "https://zypher.lat" }];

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
  const [embutido, setEmbutido] = useState(false);
  const abrirJanela = (url: string, nome: string) => {
    const w = Math.min(1280, window.screen.availWidth - 80);
    const h = Math.min(900, window.screen.availHeight - 80);
    const janela = window.open(url, `ninja-${nome}`, `popup=yes,width=${w},height=${h},left=40,top=40`);
    if (janela) janela.focus();
    else window.open(url, "_blank", "noopener,noreferrer");
  };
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
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => abrirJanela(p.url, p.id)} className="inline-flex items-center gap-1 rounded border border-primary px-3 py-1.5 text-sm text-primary hover:bg-muted">
                <AppWindow className="h-4 w-4" /> Abrir {p.nome} em janela
              </button>
              <button type="button" onClick={() => setEmbutido((v) => !v)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
                {embutido ? <X className="h-4 w-4" /> : <PanelTop className="h-4 w-4" />} {embutido ? "Fechar aqui dentro" : "Abrir aqui dentro"}
              </button>
              {embutido && (
                <button type="button" onClick={() => setRecarga((n) => n + 1)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
                  <RotateCw className="h-4 w-4" /> Recarregar
                </button>
              )}
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
                <ExternalLink className="h-4 w-4" /> Nova aba
              </a>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Recomendado: "Abrir {p.nome} em janela" — abre uma janela separada, sem nova aba, e o login funciona normalmente. "Abrir aqui dentro" pode travar depois do login, porque o navegador bloqueia o login de outro site dentro desta página.
          </p>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Vendas da {p.nome} no NINJA</h3>
            <p className="text-xs text-muted-foreground">Cada venda confirmada na {p.nome} chega aqui na hora, com a assinatura conferida. Saques e transferências nunca são feitos por aqui.</p>
            <WebhookPanel projectId={projectId} provider="zypher" />
          </div>
          {p.id === "zypher" && <ZypherBalancePanel />}
          {embutido && (
            <iframe key={recarga} src={p.url} title={p.nome} allow="clipboard-read; clipboard-write" className="h-[70vh] w-full rounded border border-border bg-background" />
          )}
        </section>
      ))}
    </AppShell>
  );
}
