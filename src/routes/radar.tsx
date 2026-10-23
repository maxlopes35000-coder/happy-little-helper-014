import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Globe2, Radar, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard, RunPanel } from "../components/modules/ModuleBoard";
import { MarketCompare } from "../components/market/MarketCompare";
import { MarketGlobe } from "../components/modules/MarketGlobe";
import { PUBLIC_MARKET_SNAPSHOT, RADAR_MARKET_COVERAGE, rankMarketOpportunities } from "../services/ninja-market-opportunity";
import { RadarDepthPanels } from "../components/modules/RadarDepthPanels";
import { RadarOfferTrendPanel } from "../components/modules/RadarOfferTrendPanel";
import { OpportunityScorePanel } from "../components/modules/OpportunityScorePanel";
import { useCurrentProject } from "../lib/ninja-data";
import { useGeoDemand } from "../lib/global-intelligence-data";

export const Route = createFileRoute("/radar")({
  head: () => ({
    meta: [
      { title: "Market Radar — NINJA PROMAX" },
      { name: "description", content: "Sinais de mercado e oportunidades com fonte, data e nível de confiança." },
      { property: "og:title", content: "Market Radar — NINJA PROMAX" },
      { property: "og:description", content: "Sinais de mercado e oportunidades com fonte, data e nível de confiança." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const { data: project } = useCurrentProject();
  const ranked = rankMarketOpportunities(PUBLIC_MARKET_SNAPSHOT);
  const geo = useGeoDemand(project?.projectId);
  const projectProps = project?.projectId ? { projectId: project.projectId } : {};
  return (
    <AppShell>
      <div className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3 flex items-center justify-between gap-3"><span className="ninja-live">SINAIS GLOBAIS</span><span className="font-mono text-[10px] tracking-[.18em] text-red-300/60">NÓ DO RADAR // {geo.data?.length ? "ÍNDICE ATIVO" : "AGUARDANDO FONTE"}</span></div>
        <PageHeader eyebrow="GLOBAL MARKET RADAR" title="Inteligência de Oportunidades" description="Pesquisa pública alimenta contexto de mercado; dados de contas conectadas só entram quando a fonte estiver realmente autorizada." />

        <section className="mb-6 grid gap-3 md:grid-cols-4">
          <SignalStat icon={<Globe2 size={17} />} value={String(RADAR_MARKET_COVERAGE.length)} label="mercados monitorados" />
          <SignalStat icon={<Radar size={17} />} value={String(geo.data?.length ?? 0)} label="países com índice de demanda" />
          <SignalStat icon={<ShieldCheck size={17} />} value="SÓ DADO REAL" label="lacunas aparecem, nunca são preenchidas" />
          <SignalStat icon={<Sparkles size={17} />} value="A CADA HORA" label="recálculo automático da nota" />
        </section>

        <MarketGlobe opportunities={ranked} geoDemand={geo.data ?? []} />
        <OpportunityScorePanel {...projectProps} />
        <RadarDepthPanels opportunities={ranked} />
        <RadarOfferTrendPanel {...projectProps} />

        <section className="mt-6 rounded-2xl border border-red-300/10 bg-black/25 p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div><p className="font-mono text-xs tracking-[.18em] text-red-300">CAMADA DE PESQUISA PÚBLICA</p><h2 className="mt-2 text-xl font-semibold text-white">Sinais que já conseguimos verificar</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Estes cartões são contexto externo e estão marcados como ESTIMADO. Eles não são dados da sua conta, não substituem integrações e não são tratados como receita, vendas ou desempenho observado.</p></div>
            <span className="rounded-full border border-amber-300/20 bg-amber-300/[.04] px-3 py-1 font-mono text-[10px] tracking-[.14em] text-amber-200">ESTIMATIVA NINJA / FONTE PÚBLICA</span>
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

        <section className="ninja-panel ninja-action mb-6 rounded-2xl p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-mono text-xs tracking-[.18em] text-red-300">GRADE GLOBAL DE OPERAÇÃO</p><h2 className="mt-2 text-xl font-semibold text-white">Cobertura preparada para expansão</h2></div><div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg border border-red-300/15 bg-red-300/[.03] px-4 py-3"><strong className="block text-lg text-red-200">{RADAR_MARKET_COVERAGE.length}</strong>MERCADOS</div><div className="rounded-lg border border-red-300/15 bg-red-300/[.03] px-4 py-3"><strong className="block text-lg text-red-200">VARREDURA</strong>SINAIS</div><div className="rounded-lg border border-red-300/15 bg-red-400/[.03] px-4 py-3"><strong className="block text-lg text-red-200">AGUARDANDO</strong>APROVAÇÃO</div></div></div></section>
        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard actionLabel="Ativar camada" items={[{ name: "Pontuação de oportunidades", detail: "Contrato de score e base de explicabilidade.", status: "ready" }, { name: "Pesquisa pública", detail: "Snapshots externos com fonte, data e confiança.", status: "ready" }, { name: "Sinais da conta", detail: "Requer fontes de dados autorizadas.", status: "pending" }, { name: "Visualização global", detail: "Camada interativa pronta; geometrias avançadas podem evoluir sem substituir o fallback.", status: "ready" }]} />
          <RunPanel title="Prontidão do radar" description="Pesquisa pública já alimenta contexto; fontes privadas continuam separadas até serem conectadas." />
        </div>
        <div className="mt-6"><MarketCompare /></div>
      </div>
    </AppShell>
  );
}

function SignalStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return <article className="rounded-xl border border-white/8 bg-black/25 p-4"><div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[9px] tracking-[.16em] text-slate-500">NINJA RADAR</span></div><p className="mt-3 text-lg font-semibold text-white">{value}</p><p className="text-xs text-slate-500">{label}</p></article>;
}
