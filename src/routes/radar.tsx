import { createFileRoute } from "@tanstack/react-router";
import { Globe2, Radar, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { MarketCompare } from "../components/market/MarketCompare";
import { MarketGlobe } from "../components/modules/MarketGlobe";
import { PUBLIC_MARKET_SNAPSHOT, RADAR_MARKET_COVERAGE, rankMarketOpportunities } from "../services/ninja-market-opportunity";

export const Route = createFileRoute("/radar")({
  head: () => ({
    meta: [
      { title: "Market Radar — NINJA PROMAX" },
      { name: "description", content: "Sinais de mercado e oportunidades com fonte, data e nível de confiança." },
    ],
  }),
  component: RadarPage,
});

function RadarPage() {
  const ranked = rankMarketOpportunities(PUBLIC_MARKET_SNAPSHOT);
  const evidence = ranked.reduce(
    (summary, item) => ({ ...summary, [item.evidenceStatus]: summary[item.evidenceStatus] + 1 }),
    { observed: 0, estimated: 0, demo: 0 },
  );

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between gap-3">
          <span className="ninja-live">GLOBAL SIGNALS</span>
          <span className="font-mono text-[10px] tracking-[.18em] text-slate-500">WEBGL // EVIDENCE FIRST</span>
        </div>
        <PageHeader
          eyebrow="GLOBAL MARKET RADAR"
          title="Opportunity Intelligence"
          description="O globo é interativo; cada sinal permanece rotulado conforme a fonte e o nível de evidência disponível."
        />

        <section className="grid gap-3 md:grid-cols-4">
          <SignalStat icon={<Globe2 size={17} />} value={String(RADAR_MARKET_COVERAGE.length)} label="mercados monitorados" />
          <SignalStat icon={<Radar size={17} />} value={String(ranked.length)} label="sinais carregados" />
          <SignalStat icon={<ShieldCheck size={17} />} value={String(evidence.observed)} label="fontes observadas" />
          <SignalStat icon={<Sparkles size={17} />} value={String(evidence.estimated + evidence.demo)} label="estimados/demo" />
        </section>

        <MarketGlobe opportunities={ranked} />

        <section className="rounded-2xl border border-red-400/15 bg-black/25 p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs tracking-[.18em] text-red-300">EVIDENCE LAYER</p>
              <h2 className="mt-2 text-xl font-semibold text-white">Sinais de mercado disponíveis</h2>
            </div>
            <p className="text-xs text-slate-500">Nenhum snapshot é apresentado como dado real sem fonte conectada.</p>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {ranked.map((item) => (
              <article key={item.id} className="rounded-xl border border-white/8 bg-white/[.02] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] tracking-[.16em] text-red-300">{item.countryCode} // {item.region}</span>
                  <span className="rounded-full border border-amber-300/20 px-2 py-1 font-mono text-[9px] text-amber-200">{item.evidenceStatus.toUpperCase()}</span>
                </div>
                <h3 className="mt-3 font-semibold text-white">{item.demandSignal}</h3>
                <div className="mt-3 space-y-2">
                  {item.evidence?.map((evidenceItem) => <p key={evidenceItem} className="text-xs leading-5 text-slate-400">• {evidenceItem}</p>)}
                </div>
                <p className="mt-4 border-t border-white/8 pt-3 text-[10px] text-slate-500">Confiança {item.confidence ?? "—"}% • {item.updatedAt ?? "sem data"}</p>
              </article>
            ))}
          </div>
        </section>

        <MarketCompare />
      </main>
    </AppShell>
  );
}

function SignalStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <article className="rounded-xl border border-white/8 bg-black/25 p-4">
      <div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[9px] tracking-[.16em] text-slate-500">NINJA RADAR</span></div>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{label}</p>
    </article>
  );
}
