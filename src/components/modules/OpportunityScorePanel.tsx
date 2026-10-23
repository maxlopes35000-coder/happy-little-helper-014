import { CalendarDays, Database, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { useOpportunityScores } from "@/lib/global-intelligence-data";
import { describeCoverage } from "@/services/global-intelligence/opportunity-scorer";
import { sourceReadiness } from "@/services/global-intelligence/market-signal-collector";
import { SOURCE_LABEL, type MarketSource } from "@/services/global-intelligence/types";

const trendView = {
  alta: { label: "ALTA", Icon: TrendingUp, cls: "text-emerald-300" },
  estavel: { label: "ESTÁVEL", Icon: Minus, cls: "text-slate-300" },
  baixa: { label: "BAIXA", Icon: TrendingDown, cls: "text-orange-300" },
} as const;

export function OpportunityScorePanel({ projectId }: { projectId?: string }) {
  const query = useOpportunityScores(projectId);
  const offers = query.data ?? [];
  const readiness = sourceReadiness();

  return (
    <section className="mt-6 rounded-2xl border border-red-300/10 bg-black/25 p-5" aria-label="Opportunity Score">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs tracking-[.18em] text-red-300">NINJA GLOBAL INTELLIGENCE ENGINE</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Opportunity Score por oferta</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            A nota é recalculada por uma rotina automática a cada hora, só com dados reais. Quando falta um critério, ele não entra na conta e aparece abaixo como faltando.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {readiness.map((s) => (
          <div key={s.source} className="rounded-lg border border-white/8 bg-black/20 p-3">
            <div className="flex items-center justify-between gap-2 text-xs"><span className="text-slate-200">{s.label}</span><span className={s.status === "ativa_via_mineracao" ? "text-emerald-300" : "text-amber-300"}>{s.status === "ativa_via_mineracao" ? "ATIVA" : "NÃO CONECTADA"}</span></div>
            <p className="mt-1 text-[11px] text-slate-500">{s.detail}</p>
          </div>
        ))}
      </div>

      {query.isLoading ? <p className="mt-5 text-sm text-slate-500">Carregando notas calculadas…</p> : null}
      {query.error ? <p className="mt-5 text-sm text-red-300">Não foi possível ler as notas agora. Nenhum número foi estimado.</p> : null}
      {!projectId ? <p className="mt-5 text-sm text-slate-500">Entre na sua conta e selecione um projeto para ver as notas.</p> : null}
      {projectId && !query.isLoading && !query.error && !offers.length ? (
        <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-black/20 p-6">
          <p className="text-sm font-medium text-white">Nenhuma oferta no radar deste projeto.</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">Use a Mineração de Ofertas para trazer ofertas observadas. A nota aparece depois da próxima rodada automática.</p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {offers.map((offer) => {
          const t = offer.score ? trendView[offer.score.trend] : null;
          return (
            <article key={offer.id} className="rounded-xl border border-white/8 bg-white/[.02] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] tracking-[.16em] text-slate-500">{offer.countryCode ?? "SEM PAÍS"} · {offer.offerType}</p>
                  <h3 className="mt-1 truncate font-semibold text-white">{offer.offerName}</h3>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl font-semibold text-red-200">{offer.score ? offer.score.value.toFixed(0) : "—"}</p>
                  {t ? <span className={`inline-flex items-center gap-1 text-[10px] ${t.cls}`}><t.Icon size={12} />{t.label}</span> : null}
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-300">
                {offer.score ? describeCoverage(offer.score.criteriaUsed, offer.score.missingCriteria) : "Sem nota — nenhum sinal real ainda para esta oferta."}
              </p>
              {offer.score ? (
                <div className="mt-3 space-y-2 border-t border-white/8 pt-3 text-[11px] text-slate-400">
                  <p className="flex items-center gap-1"><Database size={12} className="text-red-300" />De onde vem este número: {offer.score.sourcesUsed.map((s) => SOURCE_LABEL[s as MarketSource] ?? s).join(", ")}</p>
                  {offer.score.seasonal.length ? (
                    <p className="flex items-start gap-1"><CalendarDays size={12} className="mt-0.5 text-red-300" />
                      <span>{offer.score.seasonal.slice(0, 3).map((m) => `${m.event} em ${m.daysUntil} dias (${m.matchType})`).join(" · ")}</span>
                    </p>
                  ) : null}
                  <p className="text-slate-500">Calculado em {formatDateTimeLocalized(offer.score.calculatedAt)}</p>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
