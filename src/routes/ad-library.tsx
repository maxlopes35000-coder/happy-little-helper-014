import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Film, Image as ImageIcon, RefreshCw, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";

type Offer = {
  offerKey: string;
  offerName: string;
  pageId: string | null;
  sourceUrl: string | null;
  observedAt: string;
  ninjaScore: number;
  longevity: string;
  mediaType: string | null;
  platforms: string[];
  activeDistinctAds: number | null;
  saturationLabel: string;
  saturationExplanation: string;
  analysis: { gatilhos: string[]; estruturaOferta: string; entrega: string; aviso: string };
  adReferences: { libraryId: string; snapshotUrl: string | null; mediaType: string | null; platforms: string[] }[];
};

const COUNTRIES = [
  ["ALL", "🌐 Global"], ["BR", "🇧🇷 Brasil"], ["US", "🇺🇸 Estados Unidos"], ["GB", "🇬🇧 Reino Unido"],
  ["DE", "🇩🇪 Alemanha"], ["FR", "🇫🇷 França"], ["ES", "🇪🇸 Espanha"], ["PT", "🇵🇹 Portugal"],
  ["CA", "🇨🇦 Canadá"], ["MX", "🇲🇽 México"], ["AU", "🇦🇺 Austrália"], ["IT", "🇮🇹 Itália"],
];

export const Route = createFileRoute("/ad-library")({ component: AdLibraryPage });

function AdLibraryPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const [offers, setOffers] = useState<Offer[]>([]);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("ALL");
  const [mediaType, setMediaType] = useState("ALL");
  const [activeStatus, setActiveStatus] = useState<"ACTIVE" | "ALL" | "INACTIVE">("ACTIVE");
  const [sort, setSort] = useState("score");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Conectando à Biblioteca de Anúncios...");
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [connectingMeta, setConnectingMeta] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);

  async function loadAds() {
    setLoading(true);
    setMessage("Buscando anúncios públicos observados na Meta...");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const response = await fetch("/api/offer-mining/search", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectId,
          searchTerms: query.trim(),
          country,
          activeStatus,
          adType: "ALL",
          mediaType,
        }),
      });
      const data = await response.json() as { connected?: boolean; message?: string; offers?: Offer[] };
      if (!response.ok) throw new Error(data.message ?? "Falha na pesquisa.");
      setOffers(data.offers ?? []);
      setLastSync(new Date().toISOString());
      setMessage(data.connected ? "Dados observados diretamente da integração oficial." : (data.message ?? "Integração ainda não autorizada."));
    } catch (error) {
      setOffers([]);
      setMessage(error instanceof Error ? error.message : "Não foi possível carregar a biblioteca.");
    } finally {
      setLoading(false);
    }
  }

  async function connectMeta() {
    if (!projectId) {
      setConnectionMessage("Selecione um projeto ativo antes de conectar a Meta.");
      return;
    }
    setConnectingMeta(true);
    setConnectionMessage(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch(`/api/integrations/oauth/start?projectId=${encodeURIComponent(projectId)}&provider=meta-ads&mode=json`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json().catch(() => ({})) as { authorizationUrl?: string; error?: string };
      if (!response.ok || !payload.authorizationUrl) {
        throw new Error(payload.error === "oauth_provider_not_configured"
          ? "OAuth da Meta ainda não está configurado no servidor."
          : "Não foi possível iniciar a autorização da Meta.");
      }
      window.location.assign(payload.authorizationUrl);
    } catch (error) {
      setConnectionMessage(error instanceof Error ? error.message : "Falha ao iniciar a autorização.");
    } finally {
      setConnectingMeta(false);
    }
  }

  useEffect(() => { void loadAds(); }, [country, mediaType, activeStatus]);

  const visible = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return [...offers]
      .filter((offer) => !normalized || offer.offerName.toLowerCase().includes(normalized) || offer.analysis.gatilhos.join(" ").toLowerCase().includes(normalized))
      .sort((a, b) => sort === "longevity" ? (b.ninjaScore - a.ninjaScore) : (b.ninjaScore - a.ninjaScore));
  }, [offers, query, sort]);

  const activeAds = visible.reduce((total, offer) => total + (offer.activeDistinctAds ?? 0), 0);
  const top = visible.slice(0, 3);

  return <AppShell>
    <main className="ninja-system-init mx-auto max-w-[1800px] p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="NINJA AD LIBRARY / C4"
        title="Biblioteca de Anúncios"
        description="Radar vivo de criativos públicos: descubra ofertas, veja a referência oficial do anúncio, filtre por país e formato e analise sinais de longevidade sem inventar performance."
      />

      <section className="mt-6 rounded-2xl border border-red-400/20 bg-black/35 p-4 shadow-[0_0_40px_rgba(255,0,51,0.06)]">
        <div className="grid gap-3 sm:grid-cols-2 2xl:flex 2xl:items-center">
          <label className="relative min-w-0 sm:col-span-2 2xl:flex-1">
            <Search size={16} className="absolute left-3 top-3.5 text-red-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void loadAds(); }} placeholder="Pesquisar oferta, anunciante ou gatilho..." className="h-11 w-full rounded-xl border border-white/10 bg-black/60 pl-10 pr-3 text-sm text-white outline-none focus:border-red-400/60" />
          </label>
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-11 rounded-xl border border-white/10 bg-black/60 px-3 text-sm text-white">{COUNTRIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <select value={mediaType} onChange={(e) => setMediaType(e.target.value)} className="h-11 rounded-xl border border-white/10 bg-black/60 px-3 text-sm text-white">
            <option value="ALL">Todos os formatos</option><option value="VIDEO">Vídeos</option><option value="IMAGE">Imagens</option><option value="MEME">Memes</option>
          </select>
          <select value={activeStatus} onChange={(e) => setActiveStatus(e.target.value as typeof activeStatus)} className="h-11 rounded-xl border border-white/10 bg-black/60 px-3 text-sm text-white">
            <option value="ACTIVE">Rodando agora</option><option value="ALL">Todos</option><option value="INACTIVE">Encerrados</option>
          </select>
          <button type="button" onClick={() => void connectMeta()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-4 text-sm font-semibold text-red-100 hover:bg-red-500/20 disabled:opacity-50" disabled={connectingMeta || !projectId}><ExternalLink size={16}/> {connectingMeta ? "Abrindo Meta…" : "Conectar Meta"}</button>
          <button type="button" onClick={() => void loadAds()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-50" disabled={loading}><RefreshCw size={16} className={loading ? "animate-spin" : ""}/> Atualizar</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {connectionMessage && <span className="text-amber-300">{connectionMessage}</span>}
          <SlidersHorizontal size={13}/> <span>Filtros globais • fonte: Meta Ad Library • cache curto para preservar limites da API</span>
          {lastSync && <span>• última consulta {new Date(lastSync).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>}
        </div>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        {[["ANÚNCIOS OBSERVADOS", String(activeAds), "OBSERVADO"], ["OFERTAS AGRUPADAS", String(visible.length), "OBSERVADO"], ["MODO", mediaType === "VIDEO" ? "VÍDEO" : "GLOBAL", "FILTRO ATIVO"]].map(([label, value, tag]) =>
          <div key={label} className="rounded-2xl border border-white/10 bg-[#0b0d13] p-4"><p className="text-[10px] tracking-[0.18em] text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-white">{value}</p><p className="mt-1 text-[10px] text-red-300">{tag}</p></div>
        )}
      </section>

      {top.length > 0 && <section className="mt-6 rounded-2xl border border-red-400/20 bg-gradient-to-r from-red-950/30 to-black p-5">
        <div className="flex items-center gap-2 text-red-300"><Sparkles size={17}/><span className="text-xs font-bold tracking-[0.18em]">NINJA RADAR — DESTAQUES OBSERVADOS</span></div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {top.map((offer) => <div key={offer.offerKey} className="rounded-xl border border-white/10 bg-black/40 p-4">
            <div className="flex items-start justify-between gap-3"><p className="truncate font-semibold text-white">{offer.offerName}</p><span className="shrink-0 rounded-full border border-red-400/30 px-2 py-1 text-[10px] text-red-300">SCORE {offer.ninjaScore}</span></div>
            <p className="mt-2 text-xs text-slate-400">{offer.longevity} • {offer.platforms.join(", ") || "plataforma não informada"}</p>
            {offer.sourceUrl && <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-red-300 hover:text-white">Abrir anúncio ao vivo <ExternalLink size={13}/></a>}
          </div>)}
        </div>
      </section>}

      <div className="mt-6 flex items-center justify-between gap-3">
        <div><p className="text-xs text-slate-400">{message}</p><p className="mt-1 text-[10px] text-slate-600">Score Ninja é ESTIMADO e não significa vendas, ROAS ou CTR.</p></div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"><option value="score">Mais relevantes</option><option value="longevity">Maior longevidade</option></select>
      </div>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((offer) => <article key={offer.offerKey} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0F16]">
          <div className="relative aspect-video bg-black/80">
            {offer.sourceUrl ? <iframe title={`Preview Meta — ${offer.offerName}`} src={offer.sourceUrl} className="h-full w-full border-0" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups" /> : <div className="flex h-full items-center justify-center text-slate-700"><Film size={42}/></div>}
            <div className="absolute left-3 top-3 flex gap-2"><span className="rounded-full bg-black/80 px-2 py-1 text-[10px] text-red-300">{offer.mediaType === "VIDEO" ? "VÍDEO" : offer.mediaType ?? "CRIATIVO"}</span><span className="rounded-full bg-black/80 px-2 py-1 text-[10px] text-slate-300">{offer.longevity}</span></div>
          </div>
          <div className="p-4">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate font-bold text-white">{offer.offerName}</h3><p className="mt-1 text-[10px] text-slate-500">{offer.platforms.join(" • ") || "plataforma não informada"}</p></div><span className="rounded-lg border border-red-400/20 px-2 py-1 text-[10px] font-bold text-red-300">NINJA {offer.ninjaScore}</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]"><div className="rounded-lg bg-white/[0.03] p-2"><span className="text-slate-600">Saturação</span><p className="mt-1 text-slate-300">{offer.saturationLabel}</p></div><div className="rounded-lg bg-white/[0.03] p-2"><span className="text-slate-600">Criativos</span><p className="mt-1 text-slate-300">{offer.activeDistinctAds ?? "—"}</p></div></div>
            <p className="mt-3 text-xs leading-5 text-slate-400">{offer.saturationExplanation}</p>
            <div className="mt-3 flex flex-wrap gap-2">{offer.analysis.gatilhos.slice(0, 4).map((hook) => <span key={hook} className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-400">{hook}</span>)}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              {offer.sourceUrl && <a href={offer.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-400"><ExternalLink size={13}/> Abrir anúncio</a>}
              {offer.pageId && <a href={`https://www.facebook.com/${offer.pageId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:text-white"><ImageIcon size={13}/> Página</a>}
            </div>
            <p className="mt-3 text-[9px] leading-4 text-slate-600">ANÁLISE: {offer.analysis.aviso}</p>
          </div>
        </article>)}
        {!loading && visible.length === 0 && <div className="col-span-full rounded-2xl border border-dashed border-white/15 p-12 text-center"><p className="text-sm font-semibold text-slate-300">Nenhum anúncio observado para este filtro.</p><p className="mt-2 text-xs text-slate-600">{message}</p></div>}
      </section>
    </main>
  </AppShell>;
}
