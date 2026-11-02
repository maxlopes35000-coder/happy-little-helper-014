import { Link } from "@tanstack/react-router";
import { CalendarDays, Flame, Globe2, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import type { HeatBand, RadarOverview } from "@/services/radar-overview";

const BAND_VIEW: Record<HeatBand, { label: string; bar: string }> = {
  muito_quente: { label: "MUITO QUENTE", bar: "bg-red-500" },
  quente: { label: "QUENTE", bar: "bg-red-500/70" },
  morno: { label: "MORNO", bar: "bg-red-500/40" },
  frio: { label: "FRIO", bar: "bg-white/20" },
};

const TREND_VIEW = {
  alta: { label: "Em alta", Icon: TrendingUp, bar: "bg-red-500" },
  estavel: { label: "Estável", Icon: Minus, bar: "bg-white/40" },
  baixa: { label: "Em baixa", Icon: TrendingDown, bar: "bg-orange-400/70" },
} as const;

type Props = { overview: RadarOverview; loading: boolean; failed: boolean; signedIn: boolean };

/** Radar 360°: heat by country, trend composition, upcoming dates and top offers — all from precomputed engine rows. */
export function Radar360Panel({ overview, loading, failed, signedIn }: Props) {
  const scored = overview.offersScored;
  return (
    <section className="mt-6 space-y-3" aria-label="Radar de Mercado 360">
      {failed ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/5 p-3 text-xs text-red-200">Não foi possível ler o radar agora. Nenhum número foi estimado no lugar.</p> : null}

      <div className="grid gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <article className="ninja-cyber-panel rounded-xl p-4">
          <Header kicker="MAPA DE CALOR" title="Demanda por país" icon={<Globe2 size={15} className="text-red-300" />} />
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(BAND_VIEW) as HeatBand[]).map((band) => (
              <span key={band} className="inline-flex items-center gap-1.5 rounded-full border border-white/8 px-2 py-1 font-mono text-[9px] tracking-[.12em] text-slate-400">
                <span className={`h-1.5 w-3 rounded-full ${BAND_VIEW[band].bar}`} />{BAND_VIEW[band].label} · {overview.bandCounts[band]}
              </span>
            ))}
          </div>
          {loading ? <p className="mt-4 text-xs text-slate-500">Carregando índice por país…</p> : overview.countries.length ? (
            <ol className="mt-4 grid gap-2 sm:grid-cols-2">
              {overview.countries.slice(0, 12).map((c, i) => (
                <li key={c.countryCode} className="rounded-lg border border-white/6 bg-white/[.02] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-200"><span className="mr-1 text-slate-600">{i + 1}.</span><b className="font-mono text-red-200">{c.countryCode}</b> · {c.offers} {c.offers === 1 ? "oferta" : "ofertas"}</span>
                    <span className="font-mono text-white">{c.intensity.toFixed(0)}<span className="text-slate-600">/100</span></span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/5"><div className={`h-full rounded-full ${BAND_VIEW[c.band].bar}`} style={{ width: `${Math.max(2, Math.min(100, c.intensity))}%` }} /></div>
                  <p className="mt-1.5 text-[9px] text-slate-600">{BAND_VIEW[c.band].label} · {c.updatedAt ? formatDateTimeLocalized(c.updatedAt) : "sem data"}</p>
                </li>
              ))}
            </ol>
          ) : (
            <Empty
              title="Nenhum país com índice ainda."
              detail={signedIn ? "O índice nasce dos sinais reais das ofertas do radar e é recalculado a cada hora." : "Entre na sua conta para ver o índice do seu projeto."}
              cta={signedIn ? { to: "/offer-mining", label: "Trazer ofertas" } : { to: "/auth", label: "Entrar" }}
            />
          )}
        </article>

        <div className="grid gap-3">
          <article className="ninja-cyber-panel rounded-xl p-4">
            <Header kicker="TENDÊNCIAS" title="Direção das ofertas com nota" icon={<Flame size={15} className="text-red-300" />} />
            {scored ? (
              <div className="mt-4 space-y-2.5">
                {(Object.keys(TREND_VIEW) as Array<keyof typeof TREND_VIEW>).map((k) => {
                  const v = TREND_VIEW[k];
                  const n = overview.trendCounts[k];
                  return (
                    <div key={k}>
                      <div className="flex items-center justify-between text-[11px]"><span className="inline-flex items-center gap-1.5 text-slate-300"><v.Icon size={12} />{v.label}</span><span className="font-mono text-white">{n}</span></div>
                      <div className="mt-1 h-1.5 rounded-full bg-white/5"><div className={`h-full rounded-full ${v.bar}`} style={{ width: `${(n / scored) * 100}%` }} /></div>
                    </div>
                  );
                })}
                {overview.trendCounts.sem_nota ? <p className="pt-1 text-[10px] text-slate-600">{overview.trendCounts.sem_nota} {overview.trendCounts.sem_nota === 1 ? "oferta ainda sem nota" : "ofertas ainda sem nota"} — ficam de fora da conta.</p> : null}
              </div>
            ) : <p className="mt-4 text-xs text-slate-500">{loading ? "Carregando…" : "Sem ofertas com nota. A tendência só aparece quando há sinais reais em datas diferentes."}</p>}
          </article>

          <article className="ninja-cyber-panel rounded-xl p-4">
            <Header kicker="CALENDÁRIO" title="Próximas datas comerciais ligadas às ofertas" icon={<CalendarDays size={15} className="text-red-300" />} />
            {overview.upcomingSeasonal.length ? (
              <ul className="mt-3 space-y-2">
                {overview.upcomingSeasonal.map((m) => (
                  <li key={`${m.country}-${m.event}-${m.date}`} className="flex items-center justify-between gap-3 rounded-lg border border-white/6 bg-white/[.02] px-3 py-2 text-[11px]">
                    <span className="min-w-0 truncate text-slate-200"><b className="font-mono text-red-200">{m.country}</b> · {m.event}</span>
                    <span className="shrink-0 text-slate-500">em {m.daysUntil} {m.daysUntil === 1 ? "dia" : "dias"} · {m.offers} {m.offers === 1 ? "oferta" : "ofertas"}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-xs text-slate-500">Nenhuma data comercial próxima casa com as ofertas do radar.</p>}
          </article>
        </div>
      </div>

      <article className="ninja-cyber-panel rounded-xl p-4">
        <Header kicker="OPORTUNIDADES" title="Ofertas com maior nota agora" icon={<TrendingUp size={15} className="text-red-300" />} />
        {overview.topOffers.length ? (
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-5">
            {overview.topOffers.map((o, i) => {
              const t = TREND_VIEW[o.trend];
              return (
                <div key={o.id} className="rounded-lg border border-white/6 bg-white/[.02] p-3">
                  <p className="font-mono text-[9px] tracking-[.14em] text-slate-600">#{i + 1} · {o.countryCode ?? "SEM PAÍS"}</p>
                  <p className="mt-1 truncate text-sm font-medium text-white" title={o.offerName}>{o.offerName}</p>
                  <div className="mt-2 flex items-center justify-between"><span className="font-mono text-xl text-red-200">{o.value.toFixed(0)}</span><span className="inline-flex items-center gap-1 text-[10px] text-slate-400"><t.Icon size={11} />{t.label}</span></div>
                </div>
              );
            })}
          </div>
        ) : <p className="mt-3 text-xs text-slate-500">Nenhuma oferta com nota calculada. A lista completa, com a origem de cada número, fica na aba Oportunidades.</p>}
        <p className="mt-3 text-[10px] text-slate-600">Última rodada do motor: {overview.lastCalculatedAt ? formatDateTimeLocalized(overview.lastCalculatedAt) : "ainda não houve cálculo para este projeto"}.</p>
      </article>
    </section>
  );
}

function Header({ kicker, title, icon }: { kicker: string; title: string; icon: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-3"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">{kicker}</p><h2 className="mt-1 text-sm font-semibold text-white">{title}</h2></div>{icon}</div>;
}

function Empty({ title, detail, cta }: { title: string; detail: string; cta: { to: "/offer-mining" | "/auth"; label: string } }) {
  return (
    <div className="mt-4 grid min-h-40 place-items-center rounded-lg border border-dashed border-white/8 p-5 text-center">
      <div>
        <Globe2 size={18} className="mx-auto text-slate-700" />
        <p className="mt-3 text-xs text-slate-400">{title}</p>
        <p className="mt-1 max-w-xs text-[10px] leading-4 text-slate-600">{detail}</p>
        <Link to={cta.to} className="mt-3 inline-flex rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-200 hover:border-red-400/50">{cta.label}</Link>
      </div>
    </div>
  );
}
