import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Clock3, ExternalLink, Globe2, Radar, Target } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { MarketCompare } from "../components/market/MarketCompare";
import { MarketGlobe } from "../components/modules/MarketGlobe";
import { PUBLIC_MARKET_SNAPSHOT, rankMarketOpportunities } from "../services/ninja-market-opportunity";
import { Radar360Panel } from "../components/modules/Radar360Panel";
import { RadarOfferTrendPanel } from "../components/modules/RadarOfferTrendPanel";
import { OpportunityScorePanel } from "../components/modules/OpportunityScorePanel";
import { useCurrentProject } from "../lib/ninja-data";
import { useGeoDemand, useOpportunityScores } from "../lib/global-intelligence-data";
import { buildRadarOverview } from "../services/radar-overview";
import { formatDateTimeLocalized } from "@/i18n/runtime";

export const Route = createFileRoute("/radar")({
  head: () => ({
    meta: [
      { title: "Radar de Mercado 360° — NINJA PROMAX" },
      { name: "description", content: "Mapa de calor por país, tendências, datas comerciais e oportunidades com fonte, data e nível de confiança." },
      { property: "og:title", content: "Radar de Mercado 360° — NINJA PROMAX" },
      { property: "og:description", content: "Mapa de calor por país, tendências, datas comerciais e oportunidades com fonte, data e nível de confiança." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const ranked = rankMarketOpportunities(PUBLIC_MARKET_SNAPSHOT);
  const geo = useGeoDemand(projectId);
  const scores = useOpportunityScores(projectId);
  const overview = useMemo(() => buildRadarOverview(geo.data ?? [], scores.data ?? []), [geo.data, scores.data]);
  const loading = Boolean(projectId) && (geo.isLoading || scores.isLoading);
  const projectProps = projectId ? { projectId } : {};
  return (
    <AppShell>
      <div className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3 flex items-center justify-between gap-3"><span className="ninja-live">SINAIS GLOBAIS</span><span className="font-mono text-[10px] tracking-[.18em] text-red-300/60">NÓ DO RADAR // {overview.countriesWithIndex ? "ÍNDICE ATIVO" : "AGUARDANDO FONTE"}</span></div>
        <PageHeader eyebrow="RADAR DE MERCADO 360°" title="Inteligência de Oportunidades" description="Onde há demanda, para onde ela está indo e quais ofertas merecem atenção — só com sinais reais, recalculados a cada hora." />

        <section className="mb-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <SignalStat icon={<Globe2 size={17} />} value={loading ? "…" : String(overview.countriesWithIndex)} label="países com índice de demanda" />
          <SignalStat icon={<Radar size={17} />} value={loading ? "…" : String(overview.offersInRadar)} label="ofertas no radar" />
          <SignalStat icon={<Target size={17} />} value={loading ? "…" : String(overview.offersScored)} label="ofertas com nota calculada" />
          <SignalStat icon={<Clock3 size={17} />} value={overview.lastCalculatedAt ? formatDateTimeLocalized(overview.lastCalculatedAt) : "—"} label="última rodada do motor" />
        </section>

        <MarketGlobe opportunities={ranked} geoDemand={geo.data ?? []} />
        <Radar360Panel overview={overview} loading={loading} failed={Boolean(geo.error || scores.error)} signedIn={Boolean(projectId)} />
        <OpportunityScorePanel {...projectProps} />
        <RadarOfferTrendPanel {...projectProps} />

        {ranked.length ? (
          <section className="mt-6 rounded-2xl border border-red-300/10 bg-black/25 p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div><p className="font-mono text-xs tracking-[.18em] text-red-300">CAMADA DE PESQUISA PÚBLICA</p><h2 className="mt-2 text-xl font-semibold text-white">Sinais que já conseguimos verificar</h2></div>
              <span className="rounded-full border border-amber-300/20 bg-amber-300/[.04] px-3 py-1 font-mono text-[10px] tracking-[.14em] text-amber-200">FONTE PÚBLICA</span>
            </div>
            <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {ranked.map((item) => <article key={item.id} className="rounded-xl border border-white/8 bg-white/[.02] p-4 transition hover:border-red-300/20">
                <div className="flex items-center justify-between gap-3"><span className="font-mono text-[10px] tracking-[.16em] text-red-300">{item.countryCode} // {item.region}</span><span className="rounded-full border border-red-300/15 px-2 py-1 text-[9px] uppercase text-red-200">{item.heat.replace("_", " ")}</span></div>
                <h3 className="mt-3 font-semibold text-white">{item.demandSignal}</h3>
                <div className="mt-3 space-y-2">{item.evidence?.map((evidence) => <p key={evidence} className="text-xs leading-5 text-slate-400">• {evidence}</p>)}</div>
                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-[10px] text-slate-500"><span>Confiança {item.confidence ?? "—"}% • {item.updatedAt ?? "sem data"}</span>{item.sourceUrl ? <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-red-300 hover:text-white"><ExternalLink size={12} />fonte</a> : null}</div>
              </article>)}
            </div>
          </section>
        ) : null}

        <div className="mt-6"><MarketCompare /></div>
      </div>
    </AppShell>
  );
}

function SignalStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return <article className="rounded-xl border border-white/8 bg-black/25 p-4"><div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[9px] tracking-[.16em] text-slate-500">NINJA RADAR</span></div><p className="mt-3 truncate text-lg font-semibold text-white">{value}</p><p className="text-xs text-slate-500">{label}</p></article>;
}
