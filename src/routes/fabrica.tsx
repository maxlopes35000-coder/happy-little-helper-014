import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { FactoryHunter } from "../components/factory/FactoryHunter";
import { FactoryCandidates } from "../components/factory/FactoryCandidates";
import { FactoryBuilds, type BuildSeed } from "../components/factory/FactoryBuilds";

const TITLE = "Fábrica de Produtos — NINJA PROMAX";
const DESCRIPTION = "Encontre oportunidades, confira direitos de uso, crie produtos digitais originais em PDF e prepare o lançamento com aprovação explícita.";
type Tab = "cacador" | "candidatos" | "criar";

export const Route = createFileRoute("/fabrica")({
  validateSearch: z.object({ aba: z.enum(["cacador", "candidatos", "criar"]).optional() }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FactoryPage,
});

function FactoryPage() {
  const { aba } = Route.useSearch();
  const tab: Tab = aba ?? "cacador";
  const navigate = useNavigate({ from: "/fabrica" });
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const [seed, setSeed] = useState<BuildSeed>(null);
  const go = (t: Tab) => navigate({ search: t === "cacador" ? {} : { aba: t } });

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="FÁBRICA // PRODUTOS" title="Fábrica de Produtos" description="Do mercado ao lançamento: busque oportunidades nos dados que o app já tem, confira os direitos de uso, crie um produto original em PDF, revise a qualidade e prepare a oferta. Nada é vendido, publicado ou anunciado sem a sua aprovação." />
        {isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : tab === "cacador" ? <FactoryHunter projectId={projectId} />
          : tab === "candidatos" ? <FactoryCandidates projectId={projectId} onCreate={(c) => { setSeed({ candidate: c }); go("criar"); }} />
          : <FactoryBuilds projectId={projectId} seed={seed} clearSeed={() => setSeed(null)} />}
      </main>
    </AppShell>
  );
}
