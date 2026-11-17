import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { ExternalLink, Filter, Radar, Search, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { supabase } from "../integrations/supabase/client";

type OfferResult = {
  offerKey: string;
  offerName: string;
  pageId: string | null;
  activeDistinctAds: number | null;
  saturationLabel: string;
  saturationExplanation: string;
  saturationEvidence: string;
  source: string;
  sourceUrl: string | null;
  observedAt: string;
  analysis: {
    gatilhos: string[];
    formatoCriativo: string;
    estruturaOferta: string;
    estruturaPagina: string;
    entrega: string;
    aviso: string;
  };
  adReferences: Array<{ libraryId: string; snapshotUrl: string | null }>;
};

export const Route = createFileRoute("/offer-mining")({ head: () => contentHead("Pesquisa de ofertas", "Pesquisa autorizada de anúncios e análise estrutural de ofertas."), component: OfferMiningPage });

function OfferMiningPage() {
  const [terms, setTerms] = useState("");
  const [country, setCountry] = useState("BR");
  const [status, setStatus] = useState<"ACTIVE" | "ALL" | "INACTIVE">("ACTIVE");
  const [healthyMin, setHealthyMin] = useState("20");
  const [healthyMax, setHealthyMax] = useState("60");
  const [results, setResults] = useState<OfferResult[]>([]);
  const [message, setMessage] = useState("Aguardando consulta à fonte pública.");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<OfferResult | null>(null);
  const { data: project } = useCurrentProject();

  async function search() {
    setLoading(true);
    setMessage("Consultando a Meta Ad Library…");
    try {
      const response = await fetch("/api/offer-mining/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ searchTerms: terms, country, activeStatus: status, adType: "ALL", healthyMin: Number(healthyMin), healthyMax: Number(healthyMax) }),
      });
      const payload = await response.json() as { offers?: OfferResult[]; message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Não foi possível consultar a Biblioteca da Meta.");
      const offers = payload.offers ?? [];
      setResults(offers);
      if (project && offers.length) {
        const rows = offers.map((offer) => ({
          project_id: project.projectId,
          organization_id: project.organizationId,
          offer_key: offer.offerKey,
          offer_name: offer.offerName,
          offer_type: "desconhecido",
          country_code: country,
          source: offer.source,
          source_url: offer.sourceUrl,
          last_seen_at: offer.observedAt,
          trend: "ESTÁVEL",
          trend_basis: "AGUARDANDO_BASE_TEMPORAL",
          analysis_summary: offer.analysis.aviso,
          recommendation: {},
          saturation_index: offer.activeDistinctAds,
          saturation_status: offer.saturationLabel,
          active_distinct_ads: offer.activeDistinctAds,
          saturation_label: offer.saturationLabel,
          destination_fingerprint: offer.offerKey,
          structured_analysis: offer.analysis,
        }));
        const { error: upsertError } = await supabase.from("market_radar_offers").upsert(rows, { onConflict: "project_id,offer_key" });
        if (upsertError) setMessage("Sinais observados, mas não foi possível persistir o radar: " + upsertError.message);
        else {
          const { data: persistedOffers } = await supabase
            .from("market_radar_offers")
            .select("id,offer_key")
            .eq("project_id", project.projectId)
            .in("offer_key", offers.map((offer) => offer.offerKey));
          const ids = new Map((persistedOffers ?? []).map((row) => [row.offer_key, row.id]));
          await supabase.from("market_radar_observations").insert(
            offers.flatMap((offer) => {
              const offerId = ids.get(offer.offerKey);
              return offerId
                ? [{
                    offer_id: offerId,
                    source: offer.source,
                    source_url: offer.sourceUrl,
                    observed_at: offer.observedAt,
                    evidence_status: "OBSERVADO",
                    raw_evidence: {
                      activeDistinctAds: offer.activeDistinctAds,
                      saturationLabel: offer.saturationLabel,
                    },
                  }]
                : [];
            }),
          );
        }
      }
      setMessage(payload.message ?? ((payload.offers?.length ?? 0) ? "Sinais públicos observados." : "Nenhum anúncio público retornado para os filtros."));
    } catch (error) {
      setResults([]);
      setMessage(error instanceof Error ? error.message : "Falha na consulta.");
    } finally {
      setLoading(false);
    }
  }

  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA OFFER MINING" title="Biblioteca de Anúncios Inteligente" description="Pesquisa pública da Meta Ad Library com sinal próprio de saturação. O sistema analisa estrutura; não baixa nem reproduz arquivos ou textos de terceiros." />

    <section className="mt-6 rounded-3xl border border-cyan-400/20 bg-[#05060A] p-6">
      <div className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
        <div>
          <div className="flex items-center gap-3"><span className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-2 text-cyan-300"><Radar size={18}/></span><div><p className="text-xs tracking-[.22em] text-cyan-300">META AD LIBRARY</p><h2 className="mt-1 text-xl font-semibold text-white">Pesquisa pública</h2></div></div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <label className="md:col-span-2 text-xs text-slate-400">Nicho / palavra-chave<input value={terms} onChange={(e) => setTerms(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white" placeholder="Ex.: curso de inglês, fitness, produto físico"/></label>
            <label className="text-xs text-slate-400">País<select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"><option value="BR">Brasil</option><option value="US">Estados Unidos</option><option value="PT">Portugal</option><option value="GB">Reino Unido</option><option value="ES">Espanha</option></select></label>
            <label className="text-xs text-slate-400">Status<select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"><option value="ACTIVE">Ativos</option><option value="ALL">Todos</option><option value="INACTIVE">Inativos</option></select></label>
            <label className="text-xs text-slate-400">Faixa saudável — mínimo<input type="number" min="1" value={healthyMin} onChange={(e) => setHealthyMin(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"/></label>
            <label className="text-xs text-slate-400">Faixa saudável — máximo<input type="number" min="1" value={healthyMax} onChange={(e) => setHealthyMax(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"/></label>
          </div>
          <button disabled={loading} onClick={search} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"><Search size={16}/>{loading ? "Consultando…" : "Pesquisar anúncios públicos"}</button>
        </div>
        <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[.04] p-5">
          <div className="flex items-center gap-2 text-cyan-300"><ShieldCheck size={17}/><span className="text-xs font-semibold tracking-[.18em]">REGRA DE USO</span></div>
          <p className="mt-4 text-sm leading-6 text-slate-300">Pode visualizar o anúncio e a página pública. A plataforma produz análise estrutural. Não existe download de vídeo/imagem de terceiro nem cópia do texto da página.</p>
          <div className="mt-4 rounded-lg border border-amber-300/10 bg-amber-300/[.03] p-3 text-xs text-amber-200">A contagem de saturação é uma estimativa própria da NINJA PROMAX, não uma métrica oficial da Meta.</div>
        </div>
      </div>
    </section>

    <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-400">{message}</div>

    <section className="mt-6 grid gap-4 lg:grid-cols-2">
      {results.map((offer) => <OfferCard key={offer.offerKey} offer={offer} onAnalyze={setSelected}/>)}
    </section>
    {!loading && results.length === 0 ? <section className="mt-6 rounded-2xl border border-dashed border-white/10 p-10 text-center"><p className="text-sm text-slate-400">Nenhum dado real retornado.</p><p className="mt-2 text-xs text-slate-600">Sem autorização da fonte, o radar permanece vazio — sem demonstrações mascaradas como dados reais.</p></section> : null}
  </main></AppShell>;
}

function OfferCard({ offer, onAnalyze }: { offer: OfferResult; onAnalyze: (offer: OfferResult) => void }) {
  const saturated = offer.saturationLabel === "SATURADO";
  return <article className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5">
    <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] tracking-[.16em] text-slate-500">{offer.source}</p><h3 className="mt-1 font-semibold text-white">{offer.offerName}</h3></div><span className={`rounded-full border px-3 py-1 text-[10px] ${saturated ? "border-orange-300/30 text-orange-200" : "border-cyan-300/20 text-cyan-200"}`}>{offer.saturationLabel}</span></div>
    <div className="mt-4 grid gap-2 text-xs text-slate-400 sm:grid-cols-2"><span>Anúncios ativos distintos: <strong className="text-white">{offer.activeDistinctAds ?? "—"}</strong></span><span>Observado em: <strong className="text-white">{formatDateLocalized(offer.observedAt)}</strong></span></div>
    <p className="mt-3 text-xs leading-5 text-slate-500">{offer.saturationExplanation}</p>
    <p className="mt-2 text-[10px] leading-5 text-amber-200/80">{offer.saturationEvidence}</p>
    <div className="mt-4 rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-xs font-semibold text-white">Análise de estrutura</p><div className="mt-3 space-y-2 text-xs text-slate-400"><p><b className="text-slate-200">Gatilhos:</b> {offer.analysis.gatilhos.join(", ")}</p><p><b className="text-slate-200">Formato:</b> {offer.analysis.formatoCriativo}</p><p><b className="text-slate-200">Oferta:</b> {offer.analysis.estruturaOferta}</p><p><b className="text-slate-200">Página:</b> {offer.analysis.estruturaPagina}</p></div><p className="mt-3 text-[10px] text-slate-500">{offer.analysis.aviso}</p></div>
    <div className="mt-4 flex flex-wrap gap-2">
      {offer.sourceUrl ? <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white">Abrir anúncio público <ExternalLink size={12}/></a> : null}
      <button onClick={() => onAnalyze(offer)} className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white">Analisar estrutura</button>
    </div>
  </article>;
}


function StructureReport({ offer, onClose }: { offer: OfferResult; onClose: () => void }) {
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
    <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-red-300/20 bg-[#08090D] p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[10px] tracking-[.18em] text-red-300">RELATÓRIO DE ANÁLISE</p><h2 className="mt-2 text-xl font-semibold text-white">{offer.offerName}</h2></div><button onClick={onClose} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400">Fechar</button></div>
      <div className="mt-5 rounded-xl border border-amber-300/15 bg-amber-300/[.03] p-4 text-xs leading-5 text-amber-100">ESTIMATIVA NINJA — análise estrutural baseada em sinais públicos. Este relatório não disponibiliza o arquivo original do anúncio e não reproduz o texto da página de terceiros.</div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 text-sm text-slate-300">
        <p><b className="text-white">Gatilhos:</b> {offer.analysis.gatilhos.join(", ")}</p>
        <p><b className="text-white">Formato:</b> {offer.analysis.formatoCriativo}</p>
        <p><b className="text-white">Oferta:</b> {offer.analysis.estruturaOferta}</p>
        <p><b className="text-white">Página:</b> {offer.analysis.estruturaPagina}</p>
        <p><b className="text-white">Entrega:</b> {offer.analysis.entrega}</p>
        <p><b className="text-white">Saturação:</b> {offer.saturationLabel} — {offer.activeDistinctAds ?? "—"} anúncios ativos distintos</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={() => window.location.assign("/creator")} className="rounded-lg bg-red-500 px-4 py-3 text-xs font-semibold text-white">Criar original no Ninja Creator Studio</button>
        {offer.sourceUrl ? <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-xs text-slate-300">Visualizar fonte pública <ExternalLink size={12}/></a> : null}
      </div>
    </div>
  </div>;
}
