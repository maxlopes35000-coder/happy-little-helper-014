import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "../components/layout/AppShell";
import { Radar360Panel } from "../components/modules/Radar360Panel";
import { RadarGlobeSection } from "../components/radar/RadarGlobeSection";
import { parseCountryParam } from "@/services/radar/globe-motion";
import { parseCompareParam } from "@/services/radar/country-compare";
import { RadarSourcesHealth } from "../components/radar/RadarSourcesHealth";
import { RadarOffersTab } from "../components/radar/RadarOffersTab";
import { RadarDatesTab } from "../components/radar/RadarDatesTab";
import { RadarCompareTab } from "../components/radar/RadarCompareTab";
import { RadarOpportunitiesTab } from "../components/radar/RadarOpportunitiesTab";
import { RadarCompetitiveTab } from "../components/radar/RadarCompetitiveTab";
import { useCurrentProject } from "../lib/ninja-data";
import { useGeoDemand, useOpportunityScores } from "../lib/global-intelligence-data";
import { useRadarRealtime } from "../lib/radar-realtime";
import { buildRadarOverview } from "../services/radar-overview";
import { Botao, Detalhes, FundoVivo } from "../components/ninja-ui";

const TABS = [
  { id: "globo", label: "Globo" },
  { id: "ofertas", label: "Ofertas" },
  { id: "infoprodutos", label: "Infoprodutos" },
  { id: "fisicos", label: "Produtos físicos" },
  { id: "datas", label: "Datas por país" },
  { id: "comparar", label: "Comparar países" },
  { id: "oportunidades", label: "Oportunidades" },
  { id: "concorrencia", label: "Concorrência" },
  { id: "fontes", label: "Fontes e saúde" },
] as const;

type RadarTab = (typeof TABS)[number]["id"];
const TAB_IDS = new Set<string>(TABS.map((t) => t.id));

export const Route = createFileRoute("/radar")({
  validateSearch: (search: Record<string, unknown>): { aba?: RadarTab; pais?: string; paises?: string } => {
    const pais = parseCountryParam(search["pais"]);
    const aba = typeof search["aba"] === "string" && TAB_IDS.has(search["aba"]) && search["aba"] !== "globo" ? (search["aba"] as RadarTab) : undefined;
    const paises = aba === "comparar" ? parseCompareParam(search["paises"]).join(",") : "";
    return { ...(aba ? { aba } : {}), ...(pais && !aba ? { pais } : {}), ...(paises ? { paises } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Radar de Mercado e Globo 3D — NINJA PROMAX" },
      { name: "description", content: "Globo 3D, ofertas em alta, datas por país, comparação de países e oportunidades — cada número com fonte, data de coleta e selo de evidência." },
      { property: "og:title", content: "Radar de Mercado e Globo 3D — NINJA PROMAX" },
      { property: "og:description", content: "Sinais reais de fontes oficiais, ofertas com nota explicada, datas comerciais por país e a saúde de cada fonte." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const { aba, pais, paises } = Route.useSearch();
  const tab: RadarTab = aba ?? "globo";
  const navigate = useNavigate({ from: "/radar" });
  const setTab = (t: RadarTab) => navigate({ search: t === "globo" ? {} : { aba: t }, replace: true });
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const geo = useGeoDemand(projectId);
  const scores = useOpportunityScores(projectId);
  const live = useRadarRealtime();
  const overview = useMemo(() => buildRadarOverview(geo.data ?? [], scores.data ?? []), [geo.data, scores.data]);
  const loading = Boolean(projectId) && (geo.isLoading || scores.isLoading);
  const projectProps = projectId ? { projectId } : {};

  return (
    <AppShell>
      <FundoVivo />
      <main className="d7-radar relative mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <header className="mb-4">
          <p className="font-mono text-[10px] tracking-[.24em] text-radar-muted">RADAR DE MERCADO · GLOBO 3D</p>
          <h1 className="mt-2 text-2xl font-semibold text-radar-silver-bright sm:text-3xl">Radar de Mercado</h1>
          <p className="mt-2 max-w-3xl text-sm text-radar-silver">Sinais por país, ofertas e fontes verificáveis. Sem sinal, sem promessa.</p>
          <div className="mt-3"><Detalhes titulo="O que é um sinal?"><p className="text-sm text-radar-silver">Cada ponto do globo vem de uma linha real de uma fonte oficial, com data de coleta e selo. Sem dado, o globo fica parado e diz o que falta conectar.</p></Detalhes></div>
        </header>

        <nav className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Abas do Radar">
          <div role="tablist" className="flex min-w-max gap-1 border-b border-radar-line">
            {TABS.map((t) => (
              <Botao key={t.id} nivel="fantasma" type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={`shrink-0 px-3 text-xs ${tab === t.id ? "border-radar-silver-bright text-radar-silver-bright" : "border-radar-line text-radar-silver"}`}>
                {t.label}
              </Botao>
            ))}
          </div>
        </nav>

        <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
          {tab === "globo" ? (
            <>
              <div className="d7-globe-frame"><RadarGlobeSection {...projectProps} {...(pais ? { initialIso: pais } : {})} live={live} onOpenSources={() => setTab("fontes")} /></div>
              <div className="mt-6">
                <Radar360Panel overview={overview} loading={loading} failed={Boolean(geo.error || scores.error)} signedIn={Boolean(projectId)} />
              </div>
            </>
          ) : tab === "ofertas" ? <RadarOffersTab {...projectProps} preset="todas" />
            : tab === "infoprodutos" ? <RadarOffersTab {...projectProps} preset="infoproduto" />
            : tab === "fisicos" ? <RadarOffersTab {...projectProps} preset="fisico" />
            : tab === "datas" ? <RadarDatesTab {...projectProps} />
            : tab === "comparar" ? <RadarCompareTab {...projectProps} picked={parseCompareParam(paises)} onPickedChange={(isos) => navigate({ search: { aba: "comparar", ...(isos.length ? { paises: isos.join(",") } : {}) }, replace: true })} />
            : tab === "oportunidades" ? <RadarOpportunitiesTab {...projectProps} />
            : tab === "concorrencia" ? <RadarCompetitiveTab {...projectProps} />
            : (
              <>
                <p className="mb-4 max-w-3xl text-sm text-radar-silver">"Conectada" só aparece depois de uma coleta real bem-sucedida. As fontes gratuitas coletam sozinhas de hora em hora, cada uma no seu ritmo. Fontes sem API pública ficam no modo assistido: link pronto e registro manual, nunca raspagem.</p>
                <RadarSourcesHealth />
              </>
            )}
        </div>
      </main>
    </AppShell>
  );
}
