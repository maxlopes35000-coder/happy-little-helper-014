import React from "react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useQuery } from "@tanstack/react-query";
import { Filter, TrendingDown, TrendingUp, Minus, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { filterRadarOffers, type RadarOffer, type RadarTrend } from "@/services/ninja-market-radar-offers";

const trends: Array<RadarTrend | "TODAS"> = ["TODAS", "EM ALTA", "ESTÁVEL", "EM BAIXA"];

export function RadarOfferTrendPanel({ projectId }: { projectId?: string }) {
  const [trend, setTrend] = React.useState<RadarTrend | "TODAS">("TODAS");
  const query = useQuery({
    queryKey: ["market-radar-offers", projectId],
    enabled: Boolean(projectId),
    staleTime: 30_000,
    queryFn: async (): Promise<RadarOffer[]> => {
      const { data, error } = await supabase
        .from("market_radar_offers")
        .select("id,offer_key,offer_name,offer_type,country_code,source,source_url,first_seen_at,last_seen_at,trend,trend_score,trend_basis,analysis_summary,recommendation,saturation_index,saturation_status")
        .eq("project_id", projectId!)
        .order("last_seen_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as RadarOffer[];
    },
  });

  const offers = filterRadarOffers(query.data ?? [], trend === "TODAS" ? undefined : trend);

  return (
    <section className="mt-6 rounded-2xl border border-red-300/10 bg-black/25 p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[.18em] text-red-300">RADAR DE OFERTAS</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Em alta e em baixa — sinais públicos</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            A tendência compara observações públicas ao longo do tempo. Não usa faturamento, vendas ou dados privados de terceiros.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {trends.map((item) => (
            <button key={item} onClick={() => setTrend(item)} className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs ${trend === item ? "border-red-300/40 bg-red-300/10 text-white" : "border-white/10 text-slate-400"}`}>
              <Filter size={12} /> {item}
            </button>
          ))}
        </div>
      </div>

      {query.isLoading ? <p className="mt-5 text-sm text-slate-500">Carregando ofertas observadas…</p> : null}
      {query.error ? <p className="mt-5 text-sm text-red-300">Não foi possível ler o radar agora. Nenhuma métrica foi estimada.</p> : null}
      {!query.isLoading && !query.error && !offers.length ? (
        <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-black/20 p-6">
          <p className="text-sm font-medium text-white">Nenhuma oferta observada nesta conta/projeto.</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">Conecte/autorize uma fonte pública quando disponível. O radar não cria ofertas demonstrativas para preencher a tela.</p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {offers.map((offer) => {
          const Icon = offer.trend === "EM ALTA" ? TrendingUp : offer.trend === "EM BAIXA" ? TrendingDown : Minus;
          const trendClass = offer.trend === "EM ALTA" ? "text-emerald-300" : offer.trend === "EM BAIXA" ? "text-orange-300" : "text-slate-300";
          const recommendation = offer.recommendation;
          return (
            <article key={offer.id} className="rounded-xl border border-white/8 bg-white/[.02] p-4">
              <div className="flex items-start justify-between gap-4">
                <div><p className="text-[10px] tracking-[.16em] text-slate-500">{offer.countryCode ?? "GLOBAL"} · {offer.offerType}</p><h3 className="mt-1 font-semibold text-white">{offer.offerName}</h3></div>
                <span className={`inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-[10px] ${trendClass}`}><Icon size={12} />{offer.trend}</span>
              </div>
              <div className="mt-4 grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
                <span>Fonte: <strong className="text-slate-200">{offer.source}</strong></span>
                <span>Entrou: <strong className="text-slate-200">{formatDateLocalized(offer.firstSeenAt)}</strong></span>
                <span>Base: <strong className="text-slate-200">{offer.trendBasis}</strong></span>
                <span>Saturação: <strong className="text-slate-200">{offer.saturationStatus === "AGUARDANDO_C4" ? "Aguardando C4" : offer.saturationIndex ?? "—"}</strong></span>
              </div>
              {offer.sourceUrl ? <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-red-300">Ver fonte <ExternalLink size={12} /></a> : null}
              {offer.analysisSummary ? <p className="mt-4 rounded-lg border border-white/8 bg-black/20 p-3 text-xs leading-5 text-slate-300">{offer.analysisSummary}</p> : null}
              {recommendation ? <div className="mt-4 space-y-2 rounded-lg border border-red-300/10 bg-red-300/[.03] p-3 text-xs"><p className="font-semibold text-white">Recomendação baseada em evidência</p><p><span className="text-slate-500">Criativo:</span> {recommendation.creative}</p><p><span className="text-slate-500">Público:</span> {recommendation.audience}</p><p><span className="text-slate-500">Campanha:</span> {recommendation.campaign}</p><p className="pt-1 text-[10px] text-slate-500">Fontes: {recommendation.evidence.join(" • ")}</p></div> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
