import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "../components/layout/AppShell";
import { MarketCompare } from "../components/market/MarketCompare";
import { Radar360Panel } from "../components/modules/Radar360Panel";
import { RadarOfferTrendPanel } from "../components/modules/RadarOfferTrendPanel";
import { OpportunityScorePanel } from "../components/modules/OpportunityScorePanel";
import { RadarGlobeSection } from "../components/radar/RadarGlobeSection";
import { RadarSourcesHealth } from "../components/radar/RadarSourcesHealth";
import { useCurrentProject } from "../lib/ninja-data";
import { useGeoDemand, useOpportunityScores } from "../lib/global-intelligence-data";
import { buildRadarOverview } from "../services/radar-overview";

type RadarTab = "globo" | "fontes";

export const Route = createFileRoute("/radar")({
  validateSearch: (search: Record<string, unknown>): { aba?: RadarTab } => (search.aba === "fontes" ? { aba: "fontes" } : {}),
  head: () => ({
    meta: [
      { title: "Radar de Mercado e Globo 3D — NINJA PROMAX" },
      { name: "description", content: "Globo 3D com ofertas, feriados por país, interesse e contexto de mercado, cada número com fonte, data de coleta e selo de evidência." },
      { property: "og:title", content: "Radar de Mercado e Globo 3D — NINJA PROMAX" },
      { property: "og:description", content: "Globo 3D com sinais reais de fontes oficiais, filtros por tema e a saúde de cada fonte." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const { aba } = Route.useSearch();
  const tab: RadarTab = aba ?? "globo";
  const navigate = useNavigate({ from: "/radar" });
  const setTab = (t: RadarTab) => navigate({ search: t === "globo" ? {} : { aba: t }, replace: true });
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const geo = useGeoDemand(projectId);
  const scores = useOpportunityScores(projectId);
  const overview = useMemo(() => buildRadarOverview(geo.data ?? [], scores.data ?? []), [geo.data, scores.data]);
  const loading = Boolean(projectId) && (geo.isLoading || scores.isLoading);
  const projectProps = projectId ? { projectId } : {};

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <header className="mb-5">
          <p className="font-mono text-[10px] tracking-[.24em] text-radar-muted">RADAR DE MERCADO · GLOBO 3D</p>
          <h1 className="mt-2 text-2xl font-semibold text-radar-silver-bright sm:text-3xl">Onde o mercado está se mexendo</h1>
          <p className="mt-2 max-w-3xl text-sm text-radar-silver">Cada ponto do globo vem de uma linha real de uma fonte oficial, com data de coleta e selo. Sem dado, o globo fica parado e diz o que falta conectar.</p>
        </header>

        <div className="mb-4 flex gap-1 border-b border-radar-line" role="tablist" aria-label="Abas do Radar">
          {([["globo", "Globo"], ["fontes", "Fontes e saúde"]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-4 py-2 text-sm transition ${tab === id ? "border-radar-silver-bright text-radar-silver-bright" : "border-transparent text-radar-muted hover:text-radar-silver"}`}>{label}</button>
          ))}
        </div>

        {tab === "globo" ? (
          <div role="tabpanel" aria-label="Globo">
            <RadarGlobeSection {...projectProps} onOpenSources={() => setTab("fontes")} />
            <div className="mt-6">
              <Radar360Panel overview={overview} loading={loading} failed={Boolean(geo.error || scores.error)} signedIn={Boolean(projectId)} />
              <OpportunityScorePanel {...projectProps} />
              <RadarOfferTrendPanel {...projectProps} />
              <div className="mt-6"><MarketCompare /></div>
            </div>
          </div>
        ) : (
          <div role="tabpanel" aria-label="Fontes e saúde">
            <p className="mb-4 max-w-3xl text-sm text-radar-silver">"Conectada" só aparece depois de uma coleta real bem-sucedida. As fontes gratuitas coletam sozinhas de hora em hora, cada uma no seu ritmo. Fontes sem API pública ficam no modo assistido: link pronto e registro manual, nunca raspagem.</p>
            <RadarSourcesHealth />
          </div>
        )}
      </div>
    </AppShell>
  );
}
