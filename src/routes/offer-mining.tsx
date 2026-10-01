import { createFileRoute } from "@tanstack/react-router";
import { Activity, Database, ExternalLink, Filter, Radar, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { buildMetaAdLibraryQuery, scoreOfferCandidate, type MetaOfferCandidate } from "../services/meta-offer-mining";

export const Route = createFileRoute("/offer-mining")({ component: OfferMiningPage });

const demoCandidates: MetaOfferCandidate[] = [
  { libraryId: "DEMO-01", pageName: "Exemplo de anunciante", creativeBodies: ["Oferta especial: veja como transformar seu resultado hoje"], captions: ["Saiba mais"], platforms: ["facebook", "instagram"], deliveryStart: "2026-09-01", snapshotUrl: "https://www.facebook.com/ads/library/" },
  { libraryId: "DEMO-02", pageName: "Exemplo de anunciante", creativeBodies: ["Últimas vagas com condição limitada"], captions: ["Quero conhecer"], platforms: ["instagram"], deliveryStart: "2026-09-05", snapshotUrl: "https://www.facebook.com/ads/library/" },
];

function OfferMiningPage() {
  const [terms, setTerms] = useState("");
  const [country, setCountry] = useState("BR");
  const [status, setStatus] = useState<"ACTIVE" | "ALL" | "INACTIVE">("ACTIVE");
  const [adType, setAdType] = useState<"ALL" | "EMPLOYMENT_ADS" | "FINANCIAL_PRODUCTS_AND_SERVICES_ADS" | "HOUSING_ADS" | "POLITICAL_AND_ISSUE_ADS">("ALL");
  const [queryPreview, setQueryPreview] = useState("");

  const candidates = useMemo(() => demoCandidates.map((candidate) => ({ ...candidate, score: scoreOfferCandidate(candidate) })).sort((a, b) => b.score - a.score), []);

  function prepareSearch() {
    const query = buildMetaAdLibraryQuery({ searchTerms: terms, country, activeStatus: status, adType });
    setQueryPreview(query.toString());
  }

  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><div className="space-y-6">
    <PageHeader eyebrow="NINJA OFFER MINING" title="Mineração de ofertas — Meta Ad Library" description="Pesquise anúncios por filtros oficiais, organize padrões de oferta e transforme observações em hipóteses de criativo. Nenhum dado demonstrativo é tratado como dado real." />

    <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-[#05060A] p-6 shadow-[0_0_70px_rgba(0,217,255,.08)]">
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(0,217,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(230,57,70,.05)_1px,transparent_1px)] [background-size:42px_42px]" />
      <div className="relative grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
        <div>
          <div className="flex items-center gap-3"><span className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-2 text-cyan-300"><Radar size={18} /></span><div><p className="text-xs tracking-[.22em] text-cyan-300">CONSOLE DE PESQUISA AO VIVO</p><h2 className="mt-1 text-xl font-semibold text-white">Radar de ofertas e criativos</h2></div></div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <label className="md:col-span-2 text-xs text-slate-400">Palavras-chave / nicho<input value={terms} onChange={(e) => setTerms(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white outline-none focus:border-cyan-300/50" placeholder="Ex.: emagrecimento, curso de inglês, renda extra" /></label>
            <label className="text-xs text-slate-400">País<select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"><option value="BR">Brasil</option><option value="US">Estados Unidos</option><option value="PT">Portugal</option><option value="GB">Reino Unido</option><option value="DE">Alemanha</option><option value="FR">França</option><option value="ES">Espanha</option><option value="IT">Itália</option><option value="NL">Países Baixos</option></select></label>
            <label className="text-xs text-slate-400">Status<select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"><option value="ACTIVE">Ativos</option><option value="ALL">Todos</option><option value="INACTIVE">Inativos</option></select></label>
            <label className="text-xs text-slate-400 md:col-span-2">Categoria<select value={adType} onChange={(e) => setAdType(e.target.value as typeof adType)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white"><option value="ALL">Todas</option><option value="FINANCIAL_PRODUCTS_AND_SERVICES_ADS">Produtos/serviços financeiros</option><option value="HOUSING_ADS">Imobiliário</option><option value="EMPLOYMENT_ADS">Emprego</option><option value="POLITICAL_AND_ISSUE_ADS">Política/questões sociais</option></select></label>
          </div>
          <button onClick={prepareSearch} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black"><Search size={16} /> Preparar pesquisa oficial</button>
          {queryPreview ? <p className="mt-3 break-all rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-500">Query preparada: {queryPreview}</p> : null}
        </div>
        <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[.04] p-5">
          <div className="flex items-center gap-2 text-cyan-300"><ShieldCheck size={17} /><span className="text-xs font-semibold tracking-[.18em]">CONFORMIDADE</span></div>
          <p className="mt-4 text-sm leading-6 text-slate-300">A mineração será feita somente por acesso autorizado à API/Biblioteca da Meta. O token fica no servidor; a interface não recebe segredo.</p>
          <div className="mt-5 grid gap-2 text-xs"><div className="flex items-center justify-between rounded-lg bg-black/25 p-3"><span className="text-slate-500">API oficial</span><span className="text-amber-300">Aguardando autorização</span></div><div className="flex items-center justify-between rounded-lg bg-black/25 p-3"><span className="text-slate-500">Modo demonstração</span><span className="text-cyan-300">Ativo</span></div></div>
          <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-white hover:text-cyan-300">Abrir Biblioteca da Meta <ExternalLink size={14} /></a>
        </div>
      </div>
    </section>

    <section className="grid gap-4 md:grid-cols-3">
      {[{ icon: Database, label: "Anúncios analisáveis", value: "—", note: "sem inventar volume" }, { icon: Activity, label: "Padrões detectados", value: "—", note: "aguardando dados reais" }, { icon: Sparkles, label: "Hipóteses de oferta", value: "—", note: "geradas após ingestão" }].map(({ icon: Icon, label, value, note }) => <div key={label} className="rounded-2xl border border-white/10 bg-[#0D0F16] p-5 shadow-[0_0_30px_rgba(230,57,70,.05)]"><Icon size={18} className="text-cyan-300" /><p className="mt-4 text-xs tracking-[.16em] text-slate-500">{label}</p><p className="mt-1 text-3xl font-semibold text-white">{value}</p><p className="mt-2 text-xs text-slate-500">{note}</p></div>)}
    </section>

    <section className="rounded-2xl border border-white/10 bg-[#0D0F16] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.2em] text-slate-500">INTELIGÊNCIA DE OFERTAS</p><h2 className="mt-2 text-lg font-semibold text-white">Amostra visual do motor</h2></div><span className="rounded-full border border-amber-300/20 bg-amber-300/5 px-3 py-1 text-xs text-amber-200">DEMO — NÃO É DADO DA META</span></div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">{candidates.map((candidate) => <article key={candidate.libraryId} className="rounded-2xl border border-white/10 bg-black/20 p-5 transition hover:border-cyan-300/25"><div className="flex items-start justify-between gap-4"><div><p className="text-xs text-slate-500">{candidate.libraryId}</p><h3 className="mt-1 font-semibold text-white">{candidate.pageName}</h3></div><span className="rounded-lg border border-cyan-300/20 bg-cyan-300/5 px-2 py-1 text-xs text-cyan-200">pontuação {candidate.score}</span></div><p className="mt-4 text-sm leading-6 text-slate-300">{candidate.creativeBodies[0]}</p><div className="mt-4 flex flex-wrap gap-2">{candidate.platforms.map((platform) => <span key={platform} className="rounded-full bg-white/5 px-2 py-1 text-[11px] text-slate-400">{platform}</span>)}</div><a href={candidate.snapshotUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs text-cyan-300">Ver referência <ExternalLink size={12} /></a></article>)}</div>
    </section>
  </div></main></AppShell>;
}
