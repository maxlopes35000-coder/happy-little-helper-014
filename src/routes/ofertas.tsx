import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink, RotateCw, Users } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

const TITLE = "Ofertas — NINJA PROMAX";
const DESCRIPTION = "Ofertas escaladas de equipes parceiras, como a Trip Angle, e as ofertas que você salvar do globo e da Biblioteca.";
const TRIP_ANGLE = "https://swipe-trip-angle.vercel.app/";

export const Route = createFileRoute("/ofertas")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: OfertasPage,
});

function OfertasPage() {
  const [recarga, setRecarga] = useState(0);
  return (
    <AppShell>
      <PageHeader eyebrow="OFERTAS" title="Ofertas" description="Ofertas já pesquisadas por equipes parceiras. Depois entram aqui também as que você salvar do globo e da Biblioteca." />
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Ofertas da Trip Angle</h2>
            <span className="text-xs rounded border border-border px-2 py-0.5 text-muted-foreground">Fonte externa · equipe Trip Angle</span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRecarga((n) => n + 1)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <RotateCw className="h-4 w-4" /> Recarregar
            </button>
            <a href={TRIP_ANGLE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <ExternalLink className="h-4 w-4" /> Abrir em nova aba
            </a>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Conteúdo e números são da Trip Angle, não conferidos pela plataforma.</p>
        <iframe key={recarga} src={TRIP_ANGLE} title="Ofertas da Trip Angle" className="h-[80vh] w-full rounded border border-border bg-background" loading="lazy" referrerPolicy="no-referrer" />
      </section>
    </AppShell>
  );
}
