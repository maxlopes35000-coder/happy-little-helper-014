/**
 * A3b — connects <GlobeTerraReal /> to the Radar data that already exists (same 20-min cache + Realtime).
 * The old RadarGlobe3D stays as the fallback: on render error or missing WebGL the section shows it instead.
 */
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import GlobeTerraReal, { isGeoGeometry, type GeoGeometry, type GlobeHandle, type Pais, type Ponto } from "./GlobeTerraReal";
import { GLOBE_SPEEDS, parseSpeed, speedRadPerSec, type GlobeSpeed } from "@/services/radar/globe-motion";
import type { CountryRef, GlobePoint, RadarOffer } from "@/services/radar/globe-points";
import { AVALIACAO_HEX, AVALIACAO_TEXTO, FILTRO_PADRAO, calorDeProcura, construirBarras, contarPorAvaliacao, type ProdutoSalvo, filtrarBarras, type Avaliacao, type FiltroBarras } from "@/services/radar/globe-bars";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Cloud, Globe2, Minus, Plus, SlidersHorizontal } from "lucide-react";
import type { GlobeLook } from "@/services/radar/globe-terra";
import { loadGlobeTextures, type LoadedTextures } from "@/lib/globe-terra-assets";
import { useGlobeTerraData, usePaisFeatures } from "@/lib/globe-terra-data";
import { SEMAFORO_AVISO } from "@/services/radar/region-light";

type UfFeature = { properties: { uf: string }; geometry: GeoGeometry };
function isUfFeature(value: unknown): value is UfFeature {
  if (!value || typeof value !== "object" || !("properties" in value) || !("geometry" in value)) return false;
  const properties = value.properties;
  return !!properties && typeof properties === "object" && "uf" in properties && typeof properties.uf === "string" && isGeoGeometry(value.geometry);
}

function isGeoGeometry(value: unknown): value is GeoGeometry {\n  if (!value || typeof value !== "object") return false;\n  const candidate = value as { type?: unknown; coordinates?: unknown };\n  if (candidate.type !== "Polygon" && candidate.type !== "MultiPolygon") return false;\n  return Array.isArray(candidate.coordinates);\n}\n\nclass Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const LOOKS: { id: GlobeLook; label: string }[] = [{ id: "terra", label: "Terra" }, { id: "noite", label: "Noite" }, { id: "prata", label: "Prata" }];

export default function RadarGlobeTerra(props: {
  points: GlobePoint[]; offers?: RadarOffer[]; produtos?: ProdutoSalvo[]; countries: Array<CountryRef & { iso_num?: string | null }>; pulseKeys: Set<string>; runningCollections: number; demo: boolean; now: Date;
  reduced: boolean; selectedIso: string | null; onSelectCountry: (iso: string | null) => void; fallback: ReactNode;
  estadoLuzes?: { uf: string; intensidade: number }[]; selectedUf?: string | null; onSelectUf?: (uf: string | null) => void;
}) {
  const [ufFeats, setUfFeats] = useState<{ uf: string; geometry: GeoGeometry }[] | null>(null);
  useEffect(() => { if (props.selectedIso !== "BR" || ufFeats) return; let on = true;
    void fetch("/mapas/br-uf.json").then((r) => r.ok ? r.json() as Promise<unknown> : null).then((j) => { if (!on || !j || typeof j !== "object" || !("features" in j) || !Array.isArray(j.features)) return; setUfFeats(j.features.filter(isUfFeature).map((f) => ({ uf: f.properties.uf, geometry: f.geometry }))); }).catch(() => undefined);
    return () => { on = false; }; }, [props.selectedIso, ufFeats]);
  const [look, setLook] = useState<GlobeLook>("terra");
  // F1: velocidade e nuvens lembradas no navegador (lidas depois de montar para não divergir do servidor)
  const [speed, setSpeed] = useState<GlobeSpeed>("normal");
  const [clouds, setClouds] = useState(true);
  useEffect(() => { try { setSpeed(parseSpeed(localStorage.getItem("ninja.globo.velocidade"))); setClouds(localStorage.getItem("ninja.globo.nuvens") !== "0"); } catch { /* sem localStorage */ } }, []);
  const chooseSpeed = (v: GlobeSpeed) => { setSpeed(v); try { localStorage.setItem("ninja.globo.velocidade", v); } catch { /* ignore */ } };
  const toggleClouds = () => setClouds((c) => { try { localStorage.setItem("ninja.globo.nuvens", c ? "0" : "1"); } catch { /* ignore */ } return !c; });
  const globe = useRef<GlobeHandle>(null);
  // F1: foco automático no país escolhido (inclusive vindo de "Ver no globo"); sem país = volta ao planeta inteiro
  const focoAnterior = useRef<string | null>(null);
  const [tex, setTex] = useState<LoadedTextures | null>(null);
  const [semWebGL, setSemWebGL] = useState(false);
  useEffect(() => { let on = true; void loadGlobeTextures().then((t) => { if (on) setTex(t); }); return () => { on = false; }; }, []);
  const feats = usePaisFeatures(props.countries, true);
  const data = useGlobeTerraData({ points: props.points, pulseKeys: props.pulseKeys, runningCollections: props.runningCollections, demo: props.demo, now: props.now });

  const paises: Pais[] = useMemo(() => (feats.data?.features ?? []).flatMap((f) => isGeoGeometry(f.geometry) ? [{ id: f.id ?? undefined, properties: { name: f.nome ?? f.nomeMapa }, geometry: f.geometry }] : []), [feats.data]);
  const isoByNum = useMemo(() => new Map((feats.data?.features ?? []).filter((f) => f.id && f.iso2).map((f) => [f.id as string, f.iso2 as string])), [feats.data]);
  const numByIso = useMemo(() => new Map([...isoByNum].map(([n, i]) => [i, n])), [isoByNum]);
  const [filtro, setFiltro] = useState<FiltroBarras>(FILTRO_PADRAO);
  const todas = useMemo(() => construirBarras({ points: props.points, offers: props.offers ?? [], produtos: props.produtos ?? [], countries: props.countries, now: props.now }), [props.points, props.offers, props.produtos, props.countries, props.now]);
  const barras = useMemo(() => filtrarBarras(todas, filtro), [todas, filtro]);
  const contagem = useMemo(() => contarPorAvaliacao(props.selectedIso ? barras.filter((b) => b.iso2 === props.selectedIso) : barras), [barras, props.selectedIso]);
  const pontos: Ponto[] = useMemo(() => barras.map((b) => ({ iso2: b.iso2, lat: b.lat, lng: b.lng, valor: b.altura, altura: b.altura, hex: AVALIACAO_HEX[b.avaliacao], tendencia: "estavel" as const, frescorMin: b.frescorMin ?? 99999, rotulo: b.rotulo })), [barras]);
  const [verCalor, setVerCalor] = useState(false);
  const calor = useMemo(() => verCalor ? calorDeProcura(props.points) : [], [verCalor, props.points]);
  const set = (k: Partial<FiltroBarras>) => setFiltro((f) => ({ ...f, ...k }));
  const togAv = (a: Avaliacao) => set({ avaliacoes: filtro.avaliacoes.includes(a) ? filtro.avaliacoes.filter((x) => x !== a) : [...filtro.avaliacoes, a] });


  const brNum = numByIso.get("BR");
  const estados = useMemo(() => props.selectedIso === "BR" && ufFeats && brNum ? { paisId: brNum, features: ufFeats, luzes: props.estadoLuzes ?? [], selecionado: props.selectedUf ?? null } : undefined,
    [props.selectedIso, ufFeats, brNum, props.estadoLuzes, props.selectedUf]);

  const pronto = !(semWebGL || !tex || feats.isLoading);
  useEffect(() => {
    if (!pronto || focoAnterior.current === props.selectedIso) return;
    const c = props.selectedIso ? props.countries.find((x) => x.iso2 === props.selectedIso) : null;
    const t = window.setTimeout(() => { if (!globe.current) return; if (c) globe.current.voarPara(c.lat, c.lng); else if (focoAnterior.current) globe.current.visaoMundial(); focoAnterior.current = props.selectedIso; }, 80);
    return () => window.clearTimeout(t);
  }, [pronto, props.selectedIso, props.countries]);

  if (semWebGL || !tex || feats.isLoading) {
    return semWebGL ? <>{props.fallback}</> : <div className="flex aspect-square max-h-[680px] w-full items-center justify-center" aria-busy><div className="h-3/4 w-3/4 animate-pulse rounded-full border border-radar-line" /></div>;
  }
  return (
    <Boundary fallback={props.fallback}>
      <div className="relative aspect-square max-h-[680px] w-full" data-globe="terra-real">
        <GlobeTerraReal ref={globe} velocidade={speedRadPerSec(speed, false)} nuvens={clouds && !props.reduced}
          pontos={pontos} calor={calor} arcos={data.arcos} pulsos={data.pulsos} paises={paises} modo={look} varrendo={data.varrendo && !props.reduced}
          texturaDia={tex.dia ?? undefined} texturaNoite={tex.noite ?? undefined} texturaAgua={tex.agua ?? undefined}
          qualidade={props.reduced ? "reduzido" : "completo"} selecionado={props.selectedIso ? numByIso.get(props.selectedIso) ?? null : null}
          onPais={(p) => props.onSelectCountry(p ? isoByNum.get(p.id) ?? null : null)} onPonto={(p) => props.onSelectCountry(p.iso2)} onSemWebGL={() => setSemWebGL(true)}
          estados={estados} onEstado={props.onSelectUf}
        />
        <div className="absolute bottom-12 right-2 max-w-[230px] border border-radar-line bg-radar-bg/85 p-2 text-[10px] text-radar-muted" aria-label="Contagem das barrinhas">
          <p className="mb-1 font-semibold text-radar-silver-bright">{props.selectedIso ? `Itens em ${props.selectedIso}` : "Itens no globo"} · {barras.length}</p>
          {(["verde", "amarelo", "vermelho", "prata"] as Avaliacao[]).map((a) => (
            <p key={a} className="flex items-center gap-1"><span aria-hidden className="inline-block h-3 w-1" style={{ background: AVALIACAO_HEX[a] }} />{AVALIACAO_TEXTO[a]}: <b className="text-radar-silver-bright">{contagem[a]}</b></p>
          ))}
          <p className="mt-1">Cada barrinha = 1 item real (oferta ou sinal). Cor = avaliação do próprio item; altura = nota ou volume.</p>
          <p className="mt-1 italic">{SEMAFORO_AVISO}</p>
          {!filtro.digital && !filtro.fisico ? <p className="mt-1 text-radar-silver-bright">Busca pausada: globo limpo para explorar os países.</p> : null}
        </div>
        <div className="absolute bottom-14 left-2 flex flex-col gap-1.5 border border-radar-line bg-radar-bg/85 p-2 text-[11px] text-radar-silver-bright" role="group" aria-label="Tipo de produto">
          <label className="flex items-center gap-2"><Switch checked={filtro.digital} onCheckedChange={(v) => set({ digital: v })} aria-label="Ofertas digitais" />Digitais <span className="text-radar-muted">(info, SaaS, low ticket)</span></label>
          <label className="flex items-center gap-2"><Switch checked={filtro.fisico} onCheckedChange={(v) => set({ fisico: v })} aria-label="Produtos físicos" />Físicos <span className="text-radar-muted">(afiliado, dropshipping)</span></label>
          <label className="flex items-center gap-2"><Switch checked={verCalor} onCheckedChange={setVerCalor} aria-label="Calor de procura" />Calor de procura <span className="text-radar-muted">(quanto se busca, não se é bom)</span></label>
          {verCalor && !calor.length ? <p className="text-[10px] text-radar-muted">Sem linhas de busca carregadas: nada para aquecer.</p> : null}
          <Popover>
            <PopoverTrigger asChild><button type="button" className="mt-0.5 flex items-center gap-1 border border-radar-line px-2 py-0.5 text-radar-silver-bright hover:border-radar-silver/60"><SlidersHorizontal size={12} />Filtrar{filtro.avaliacoes.length < 4 || filtro.frescoMaxHoras || filtro.alturaMin || filtro.pais || !filtro.sinais || !filtro.datas ? " •" : ""}</button></PopoverTrigger>
            <PopoverContent align="start" className="w-72 space-y-3 border-radar-line bg-radar-bg text-xs text-radar-silver-bright">
              <div><p className="mb-1 text-radar-muted">Avaliação</p><div className="flex flex-wrap gap-1">
                {(["verde", "amarelo", "vermelho", "prata"] as Avaliacao[]).map((a) => (
                  <button key={a} type="button" aria-pressed={filtro.avaliacoes.includes(a)} onClick={() => togAv(a)} className={`flex items-center gap-1 border px-2 py-0.5 ${filtro.avaliacoes.includes(a) ? "border-radar-silver/60 bg-radar-silver/10" : "border-radar-line text-radar-muted"}`}><span className="inline-block h-2 w-2" style={{ background: AVALIACAO_HEX[a] }} />{AVALIACAO_TEXTO[a]}</button>))}
                <button type="button" onClick={() => set({ avaliacoes: ["verde"] })} className="border border-radar-line px-2 py-0.5">Só os que dão bom</button>
              </div></div>
              <div className="space-y-1"><p className="text-radar-muted">Mostrar também</p>
                <label className="flex items-center gap-2"><Switch checked={filtro.sinais} onCheckedChange={(v) => set({ sinais: v })} />Sinais de mercado (busca, vídeo, interesse)</label>
                <label className="flex items-center gap-2"><Switch checked={filtro.datas} onCheckedChange={(v) => set({ datas: v })} />Datas comemorativas</label>
              </div>
              <div><p className="mb-1 text-radar-muted">Frescor do dado</p><div className="flex gap-1">
                {([[null, "Tudo"], [24, "24 h"], [168, "7 dias"], [720, "30 dias"]] as [number | null, string][]).map(([h, l]) => (
                  <button key={l} type="button" aria-pressed={filtro.frescoMaxHoras === h} onClick={() => set({ frescoMaxHoras: h })} className={`border px-2 py-0.5 ${filtro.frescoMaxHoras === h ? "border-radar-silver/60 bg-radar-silver/10" : "border-radar-line text-radar-muted"}`}>{l}</button>))}
              </div></div>
              <div><p className="mb-1 text-radar-muted">Força mínima (nota/volume): {Math.round(filtro.alturaMin * 100)}%</p>
                <input type="range" min={0} max={90} step={10} value={filtro.alturaMin * 100} onChange={(e) => set({ alturaMin: Number(e.target.value) / 100 })} className="w-full accent-[var(--radar-silver,currentColor)]" aria-label="Força mínima" /></div>
              <div><p className="mb-1 text-radar-muted">País</p><input value={filtro.pais} onChange={(e) => set({ pais: e.target.value })} placeholder="ex.: Brasil ou BR" className="w-full border border-radar-line bg-transparent px-2 py-1" /></div>
              <button type="button" onClick={() => setFiltro(FILTRO_PADRAO)} className="underline text-radar-muted">Limpar filtros</button>
            </PopoverContent>
          </Popover>
        </div>
        <div className="absolute left-2 top-[4.5rem] z-10 flex flex-col gap-1 text-[11px]" role="group" aria-label="Controles do globo">
          <div className="flex gap-1">
            <button type="button" onClick={() => globe.current?.zoom(0.8)} aria-label="Aproximar" title="Aproximar" className="border border-radar-line bg-radar-bg/80 p-1 text-radar-silver-bright hover:border-radar-silver/60"><Plus size={14} /></button>
            <button type="button" onClick={() => globe.current?.zoom(1.25)} aria-label="Afastar" title="Afastar" className="border border-radar-line bg-radar-bg/80 p-1 text-radar-silver-bright hover:border-radar-silver/60"><Minus size={14} /></button>
            <button type="button" onClick={() => { props.onSelectCountry(null); globe.current?.visaoMundial(); }} title="Voltar ao planeta inteiro" className="flex items-center gap-1 border border-radar-line bg-radar-bg/80 px-2 py-0.5 text-radar-silver-bright hover:border-radar-silver/60"><Globe2 size={12} />Mundo</button>
            {!props.reduced ? <button type="button" onClick={toggleClouds} aria-pressed={clouds} title="Nuvens decorativas (não são dados)" className={`flex items-center gap-1 border px-2 py-0.5 ${clouds ? "border-radar-silver/60 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line bg-radar-bg/70 text-radar-muted"}`}><Cloud size={12} />Nuvens</button> : null}
          </div>
          {(
            <div className="flex items-center gap-1" role="group" aria-label="Velocidade do giro">
              <span className="text-[10px] text-radar-muted">Giro</span>
              {GLOBE_SPEEDS.map((v) => <button key={v.id} type="button" aria-pressed={speed === v.id} onClick={() => chooseSpeed(v.id)} className={`border px-1.5 py-0.5 text-[10px] ${speed === v.id ? "border-radar-silver/60 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line bg-radar-bg/70 text-radar-muted"}`}>{v.label}</button>)}
            </div>
          )}
        </div>
        <div className="absolute right-2 top-2 flex gap-1" role="group" aria-label="Aparência do globo">
          {LOOKS.map((l) => (
            <button key={l.id} type="button" aria-pressed={look === l.id} onClick={() => setLook(l.id)}
              className={`border px-2 py-0.5 text-[11px] ${look === l.id ? "border-radar-silver/60 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line bg-radar-bg/70 text-radar-muted"}`}>{l.label}</button>
          ))}
        </div>
        {data.arcosMotivo ? <p className="absolute bottom-2 left-2 max-w-sm text-[10px] text-radar-muted">{data.arcosMotivo}</p> : null}
        {tex.failed.length ? <p className="absolute bottom-2 right-2 text-[10px] text-radar-muted">Foto da Terra indisponível: usando Terra de reserva.</p> : null}
      </div>
    </Boundary>
  );
}
