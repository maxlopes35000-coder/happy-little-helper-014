import { CountryContextCard } from "./CountryContextCard";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listTrendingProducts } from "@/lib/radar-products.functions";
import type { ProdutoSalvo } from "@/services/radar/globe-bars";
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, Clock3, Globe2, Layers, PlugZap, SlidersHorizontal, TrendingUp } from "lucide-react";
import { useShellPreferences } from "@/lib/shell-preferences";
import { useRadarCollections, useRadarCounters, useRadarCountries, useRadarGlobeRows, useRadarOffers, useRadarSources } from "@/lib/radar-data";
import {
  DEFAULT_FILTERS, LAYERS, PULSE_WINDOW_MINUTES, buildGlobePoints, detectWebGL, freshPulseKeys, limitPoints, performanceModeFromEffects, pointsForMode,
  type GlobeFilters, type LayerId, type PerformanceMode,
} from "@/services/radar/globe-points";
import { formatDuration, freshnessLabel } from "@/services/radar/sources";
import { RadarGlobe2D } from "./RadarGlobe2D";
import { RadarCountryPanel } from "./RadarCountryPanel";
import { RegionSourcesCard } from "./RegionSourcesCard";
import { BrazilStatesCard, type EstadoLuz } from "./BrazilStatesCard";
import { CitiesCard, CountryRegionsCard, BR_STATES_FOR_CITIES } from "./RegionsCard";
import { RadarTrendingStrip } from "./RadarTrendingStrip";
import { RadarCaptureDesk } from "./RadarCaptureDesk";
import { LiveHud } from "./RadarLiveHud";
import { useSignedIn } from "@/lib/session-retry";

const RadarGlobe3D = lazy(() => import("./RadarGlobe3D"));
const RadarGlobeTerra = lazy(() => import("./RadarGlobeTerra"));

const DEFAULT_LAYERS: LayerId[] = ["ofertas", "datas", "interesse", "video", "busca", "anuncios", "vendas"];
const LANG_LABEL: Record<string, string> = { por: "Português", spa: "Espanhol", eng: "Inglês", fra: "Francês", deu: "Alemão", ita: "Italiano", jpn: "Japonês" };

export function RadarGlobeSection({ projectId, onOpenSources, live, initialIso }: { projectId?: string; onOpenSources: () => void; live?: { connected: boolean; lastEventAt: string | null }; initialIso?: string }) {
  const prefs = useShellPreferences();
  const [hydrated, setHydrated] = useState(false);
  const [webgl, setWebgl] = useState<"checking" | "ok" | "none">("checking");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [modeOverride, setModeOverride] = useState<PerformanceMode | null>(null);
  const [smallScreen, setSmallScreen] = useState(false);
  const [layers, setLayers] = useState<Set<LayerId>>(new Set(DEFAULT_LAYERS));
  const [filters, setFilters] = useState<GlobeFilters>(DEFAULT_FILTERS);
  const [selectedIso, setSelectedIso] = useState<string | null>(initialIso ?? null);
  // "Ver no globo": a new ?pais= selects that country (the globe flies there on its own)
  useEffect(() => { if (initialIso) setSelectedIso(initialIso); }, [initialIso]);
  const [estadoLuzes, setEstadoLuzes] = useState<EstadoLuz[]>([]);
  const [selectedUf, setSelectedUf] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  // Re-evaluates freshness/pulses every minute so a pulse stops by itself once the data is no longer new.
  useEffect(() => { const id = window.setInterval(() => setClock(Date.now()), 60_000); return () => window.clearInterval(id); }, []);

  useEffect(() => {
    setHydrated(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    setSmallScreen(window.matchMedia("(max-width: 767px)").matches);
    const canvas = document.createElement("canvas");
    setWebgl(detectWebGL((kind) => canvas.getContext(kind)) ? "ok" : "none");
  }, []);

  const signedIn = useSignedIn();
  const rows = useRadarGlobeRows();
  const countries = useRadarCountries();
  const offers = useRadarOffers(projectId);
  const fetchProdutos = useServerFn(listTrendingProducts);
  const produtosQ = useQuery({ queryKey: ["radar", "globe-products", projectId], enabled: Boolean(projectId), staleTime: 5 * 60_000, queryFn: () => fetchProdutos({ data: { projectId: projectId! } }) });
  const produtos = (produtosQ.data?.rows ?? []) as ProdutoSalvo[];
  const sources = useRadarSources();
  const collections = useRadarCollections();
  const counters = useRadarCounters();

  // "now" = latest of the minute clock and the last successful reads (same moments the old recompute used)
  const now = useMemo(() => new Date(Math.max(clock, rows.dataUpdatedAt, offers.dataUpdatedAt)), [clock, rows.dataUpdatedAt, offers.dataUpdatedAt]);
  const built = useMemo(() => buildGlobePoints({ rows: rows.data ?? [], offers: offers.data ?? [], countries: countries.data ?? [], layers, filters, now }),
    [rows.data, offers.data, countries.data, layers, filters, now]);
  const baseMode = performanceModeFromEffects(prefs.effects, reducedMotion);
  const mode: PerformanceMode = modeOverride ?? (smallScreen && baseMode === "completo" ? "reduzido" : baseMode);
  const demo = prefs.radarDemo;
  const shown = useMemo(() => limitPoints(pointsForMode(built.points, demo), mode === "desligado" ? "completo" : mode), [built.points, demo, mode]);

  const pulses = useMemo(() => (demo ? new Set<string>() : freshPulseKeys(shown, now)), [shown, now, demo]);
  const categories = useMemo(() => [...new Set((offers.data ?? []).map((o) => o.category).filter((c): c is string => Boolean(c)))].sort(), [offers.data]);
  const running = (collections.data ?? []).filter((c) => c.status === "rodando");
  const lastOk = (collections.data ?? []).find((c) => c.status === "sucesso" || c.status === "parcial");
  const apiSources = (sources.data ?? []).filter((s) => s.kind === "api_oficial" || s.kind === "interno");
  const connected = apiSources.filter((s) => s.state === "conectada").length;
  const offersUp = (offers.data ?? []).filter((o) => o.trend === "alta").length;
  const layerHasData = (id: LayerId) => {
    const info = LAYERS.find((l) => l.id === id)!;
    if (id === "ofertas") return (offers.data ?? []).some((o) => o.countryCode);
    return (rows.data ?? []).some((r) => r.layer === info.viewLayer);
  };
  const loading = rows.isLoading || countries.isLoading;
  const failed = rows.error || countries.error;
  const noRealData = !loading && !failed && !(rows.data?.length) && !(offers.data ?? []).some((o) => o.countryCode);
  const signedOut = signedIn === false;
  // The per-layer "waiting" list is only true when the data really loaded; after a failure or without sign-in it would lie.
  const showLayerStatus = !demo && !signedOut && !noRealData && !loading && !failed;
  const languages = useMemo(() => [...new Set((countries.data ?? []).flatMap((c) => c.languages))].filter((l) => LANG_LABEL[l]).sort(), [countries.data]);

  const toggleLayer = (id: LayerId) => setLayers((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const setF = <K extends keyof GlobeFilters>(k: K, v: GlobeFilters[K]) => setFilters((f) => ({ ...f, [k]: v }));
  const filtersActive = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const selectedCountry = countries.data?.find((c) => c.iso2 === selectedIso);

  return (
    <section className="radar-cut relative border border-radar-line bg-radar-bg p-4 sm:p-5" aria-label="Globo do Radar de Mercado">
      {/* Real counters */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Counter icon={<Activity size={15} />} label="sinais nas últimas 24h" value={counters.isLoading ? "…" : String(counters.data?.signals24h ?? "—")} />
        <Counter icon={<PlugZap size={15} />} label="fontes conectadas" value={sources.isLoading ? "…" : `${connected} de ${apiSources.length}`} />
        <Counter icon={<Clock3 size={15} />} label="última coleta" value={lastOk?.finished_at ? `há ${formatDuration((Date.now() - new Date(lastOk.finished_at).getTime()) / 60_000)}` : "nenhuma"} />
        <Counter icon={<TrendingUp size={15} />} label="ofertas em alta agora" value={offers.isLoading ? "…" : String(offersUp)} />
      </div>

      {/* Layers */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Camadas do globo">
        <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] tracking-[.16em] text-radar-muted"><Layers size={12} />CAMADAS</span>
        {LAYERS.map((l) => {
          const has = layerHasData(l.id);
          const on = layers.has(l.id);
          return (
            <button key={l.id} type="button" aria-pressed={on} onClick={() => toggleLayer(l.id)} title={has ? l.what : `${l.what} ${l.waitingReason ?? "Sem dados ainda."}`}
              className={`radar-cut-sm border px-2.5 py-1 text-[11px] transition ${on ? "border-radar-silver/50 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line text-radar-muted"} ${has ? "" : "opacity-60"}`}>
              {l.label}{has ? "" : " · aguardando"}
            </button>
          );
        })}
        <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className="ml-auto inline-flex items-center gap-1 border border-radar-line px-2.5 py-1 text-[11px] text-radar-silver hover:border-radar-silver/40"><SlidersHorizontal size={12} />Filtros{filtersActive ? " (ativos)" : ""}</button>
      </div>

      {showFilters ? (
        <div className="mt-3 grid gap-3 border border-radar-line bg-radar-surface p-3 text-[11px] text-radar-silver sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Filtros temáticos">
          <Field label="País"><input value={filters.country} onChange={(e) => setF("country", e.target.value)} placeholder="Ex.: Brasil ou BR" className="w-full border border-radar-line bg-radar-bg px-2 py-1 text-radar-silver-bright" /></Field>
          <Field label="Idioma"><select value={filters.language} onChange={(e) => setF("language", e.target.value)} className="w-full border border-radar-line bg-radar-bg px-2 py-1"><option value="todos">Todos</option>{languages.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}</select></Field>
          <Field label="Janela"><select value={filters.window} onChange={(e) => setF("window", e.target.value as GlobeFilters["window"])} className="w-full border border-radar-line bg-radar-bg px-2 py-1"><option value="tudo">Tudo</option><option value="24h">24 horas</option><option value="7d">7 dias</option><option value="30d">30 dias</option><option value="12m">12 meses</option></select></Field>
          <Field label="Data comemorativa"><select value={filters.datesWithinDays} onChange={(e) => setF("datesWithinDays", Number(e.target.value) as GlobeFilters["datesWithinDays"])} className="w-full border border-radar-line bg-radar-bg px-2 py-1"><option value={7}>Próximos 7 dias</option><option value={30}>Próximos 30 dias</option><option value={60}>Próximos 60 dias</option></select></Field>
          <Field label="Tendência"><select value={filters.trend} onChange={(e) => setF("trend", e.target.value as GlobeFilters["trend"])} className="w-full border border-radar-line bg-radar-bg px-2 py-1"><option value="todas">Todas</option><option value="alta">Em alta</option><option value="estavel">Estável</option><option value="baixa">Em baixa</option></select></Field>
          <Field label="Tipo de produto"><select value={filters.offerType} onChange={(e) => setF("offerType", e.target.value as GlobeFilters["offerType"])} className="w-full border border-radar-line bg-radar-bg px-2 py-1"><option value="todos">Todos</option><option value="infoproduto">Infoproduto</option><option value="fisico">Físico</option></select></Field>
          <Field label={`Nota: ${filters.minScore} a ${filters.maxScore}`}><div className="flex gap-2"><input type="number" min={0} max={100} value={filters.minScore} onChange={(e) => setF("minScore", Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className="w-full border border-radar-line bg-radar-bg px-2 py-1" aria-label="Nota mínima" /><input type="number" min={0} max={100} value={filters.maxScore} onChange={(e) => setF("maxScore", Math.max(0, Math.min(100, Number(e.target.value) || 100)))} className="w-full border border-radar-line bg-radar-bg px-2 py-1" aria-label="Nota máxima" /></div></Field>
          <Field label="Nicho"><select value={filters.category} onChange={(e) => setF("category", e.target.value)} disabled={!categories.length} className="w-full border border-radar-line bg-radar-bg px-2 py-1 disabled:cursor-not-allowed disabled:opacity-60"><option value="todas">{categories.length ? "Todos" : "Nenhuma oferta com nicho"}</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select>{!categories.length ? <span className="mt-1 block text-[10px] text-radar-muted">Informe a categoria ao cadastrar ou importar ofertas.</span> : null}</Field>
          <p className="text-[10px] text-radar-muted sm:col-span-2 lg:col-span-4">Tipo, tendência e nota valem para ofertas; janela e país valem para tudo. {filtersActive ? <button type="button" className="underline" onClick={() => setFilters(DEFAULT_FILTERS)}>Limpar filtros</button> : null}</p>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="relative min-w-0">
          {/* Status line */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[.14em] text-radar-muted">
            <span className="inline-flex items-center gap-1.5"><Globe2 size={12} />{demo ? "MODO DEMONSTRAÇÃO" : running.length ? `COLETANDO AGORA (${running.length})` : "EM REPOUSO"} · {shown.length} PONTO(S){pulses.size ? ` · ${pulses.size} COM DADO NOVO` : ""}{live?.connected ? " · ESCUTANDO COLETAS" : ""}</span>
            <span className="inline-flex items-center gap-1" role="group" aria-label="Modo de desempenho">
              {(["completo", "reduzido", "desligado"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setModeOverride(m)} className={`border px-1.5 py-0.5 ${mode === m ? "border-radar-silver/50 text-radar-silver-bright" : "border-radar-line"}`}>{m === "completo" ? "Completo" : m === "reduzido" ? "Reduzido" : "Desligado"}</button>)}
            </span>
          </div>

          <div className="relative overflow-hidden">
            {signedOut && !demo ? (
              <div role="status" className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 border border-radar-line p-6 text-center text-sm text-radar-silver">
                <p className="font-medium text-radar-silver-bright">Entre na sua conta para ver o Radar ao vivo.</p>
                <p className="max-w-md text-xs text-radar-muted">Os sinais coletados (feriados, Wikipédia, YouTube) só aparecem para quem está conectado.</p>
                <Link to="/auth" className="underline">Entrar</Link>
              </div>
            ) : loading || !hydrated || webgl === "checking" ? (
              <div className="flex aspect-square max-h-[680px] w-full items-center justify-center" aria-busy><div className="h-3/4 w-3/4 animate-pulse rounded-full border border-radar-line bg-radar-surface" /></div>
            ) : failed ? (
              <div role="alert" className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 border border-radar-danger/40 p-6 text-center text-sm text-radar-danger">Não foi possível carregar os dados do globo.<span className="text-xs text-radar-muted">{(rows.error ?? countries.error) instanceof Error ? (rows.error ?? countries.error)!.message : "Erro ao ler os dados."} Se a sua sessão expirou, entre de novo.</span><button type="button" className="underline" onClick={() => { void rows.refetch(); void countries.refetch(); void counters.refetch(); void sources.refetch(); }}>Tentar de novo</button></div>
            ) : mode === "desligado" || webgl === "none" ? (
              <div>
                <RadarGlobe2D points={shown} countries={countries.data ?? []} selectedIso={selectedIso} onSelectCountry={setSelectedIso} />
                <p className="mt-2 text-[11px] text-radar-muted" role="status">{webgl === "none" ? "Este aparelho não tem WebGL: mostrando o mapa plano com os mesmos dados." : "Globo 3D desligado (modo Desligado): mostrando o mapa plano."}</p>
              </div>
            ) : (
              <Suspense fallback={<div className="flex aspect-square max-h-[680px] w-full items-center justify-center"><div className="h-3/4 w-3/4 animate-pulse rounded-full border border-radar-line" /></div>}>
                <div className="relative">
                  <RadarGlobeTerra points={shown} countries={countries.data ?? []} offers={demo ? [] : (offers.data ?? [])} produtos={demo ? [] : produtos} pulseKeys={pulses} runningCollections={running.length} demo={demo} now={now}
                    reduced={reducedMotion || mode !== "completo"} selectedIso={selectedIso} onSelectCountry={setSelectedIso}
                    estadoLuzes={estadoLuzes} selectedUf={selectedUf} onSelectUf={setSelectedUf}
                    fallback={<RadarGlobe3D points={shown} mode={mode} reducedMotion={reducedMotion} selectedIso={selectedIso} onSelectCountry={setSelectedIso} pulseKeys={pulses} />} />
                </div>
              </Suspense>
            )}
            <LiveHud points={shown.length} pulses={pulses.size} live={live?.connected ?? false} />
            {demo ? <div className="radar-watermark" aria-hidden>DEMONSTRAÇÃO</div> : null}
          </div>

          {/* Honest states */}
          {demo ? <p className="mt-2 border border-radar-attention/40 p-2 text-xs text-radar-attention" role="status">Modo Demonstração ligado: todos os pontos são fictícios e os dados reais estão escondidos. <Link to="/settings/appearance" className="underline">Desligar em Configurações → Aparência</Link>.</p> : null}
          {!demo && !signedOut && noRealData ? (
            <div className="mt-2 border border-radar-line p-3 text-xs text-radar-silver" role="status">
              <p className="font-medium text-radar-silver-bright">Nenhum sinal ainda — aguardando conexão.</p>
              <p className="mt-1 text-radar-muted">O globo fica parado até chegar um dado real. As fontes gratuitas (feriados, Wikipédia, Google Trends, Banco Mundial) coletam sozinhas, sem credencial; você também pode coletar agora.</p>
              <button type="button" onClick={onOpenSources} className="mt-2 underline">Abrir Fontes e saúde</button>
            </div>
          ) : null}
          {showLayerStatus ? (
            <ul className="mt-2 space-y-0.5 text-[11px] text-radar-muted" role="status">
              {LAYERS.filter((l) => layers.has(l.id) && !layerHasData(l.id)).map((l) => <li key={l.id}>• {l.label}: {l.waitingReason ?? (l.id === "ofertas" ? "nenhuma oferta com país registrada ainda." : "sem dados.")}</li>)}
              {built.stale.length ? <li>• {built.stale.length} ponto(s) apagados por estarem DESATUALIZADOS (mais de 2× o tempo normal de coleta).</li> : null}
              {built.offersWithoutCountry ? <li>• {built.offersWithoutCountry} oferta(s) sem país não viram ponto. Edite a oferta e informe o país.</li> : null}
              {built.hiddenByFilters ? <li>• {built.hiddenByFilters} item(ns) escondidos pelos filtros.</li> : null}
            </ul>
          ) : null}
          <Legend />
          <RadarTrendingStrip projectId={projectId} demo={demo} onSelectCountry={setSelectedIso} />
        </div>

        <div className="min-w-0">
          {selectedIso ? (
            <><CountryContextCard iso2={selectedIso} /><RegionSourcesCard iso2={selectedIso} points={shown} now={now} />{selectedIso === "BR" ? <><BrazilStatesCard onLuzes={setEstadoLuzes} ufSelecionada={selectedUf} /><CitiesCard country="BR" states={BR_STATES_FOR_CITIES} /></> : null}{selectedIso === "US" || selectedIso === "MX" || selectedIso === "PT" ? <CountryRegionsCard key={selectedIso} country={selectedIso} /> : null}<RadarCountryPanel projectId={projectId} iso2={selectedIso} country={selectedCountry} offers={offers.data ?? []} demoMode={demo} onClose={() => setSelectedIso(null)} /></>
          ) : (
            <RadarCaptureDesk points={shown} now={now} onSelect={setSelectedIso} loading={loading} />
          )}
        </div>
      </div>
    </section>
  );
}

function Counter({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="radar-cut-sm border border-radar-line bg-radar-surface p-3"><div className="flex items-center gap-1.5 text-radar-silver">{icon}<span className="font-mono text-[9px] tracking-[.16em] text-radar-muted">DADO REAL</span></div><p className="mt-1.5 truncate font-mono text-lg text-radar-silver-bright">{value}</p><p className="text-[11px] text-radar-muted">{label}</p></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-radar-muted">{label}</span>{children}</label>;
}

function Legend() {
  return (
    <div className="mt-3 flex flex-wrap gap-3 border-t border-radar-line pt-3 text-[10px] text-radar-muted">
      <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-radar-silver-bright" />estável / neutro</span>
      <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-radar-positive" />em alta</span>
      <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-radar-info" />em baixa</span>
      <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-radar-attention" />atenção (data em até 14 dias)</span>
      <span>Tamanho = nota ou proximidade · brilho = frescor do dado · pulso = dado chegou nos últimos {PULSE_WINDOW_MINUTES} min</span>
    </div>
  );
}
