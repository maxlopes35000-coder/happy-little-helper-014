/**
 * A3b — connects <GlobeTerraReal /> to the Radar data that already exists (same 20-min cache + Realtime).
 * The old RadarGlobe3D stays as the fallback: on render error or missing WebGL the section shows it instead.
 */
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import GlobeTerraReal, { type Pais, type Ponto } from "./GlobeTerraReal";
import type { CountryRef, GlobePoint } from "@/services/radar/globe-points";
import type { GlobeLook } from "@/services/radar/globe-terra";
import { loadGlobeTextures, type LoadedTextures } from "@/lib/globe-terra-assets";
import { useGlobeTerraData, usePaisFeatures } from "@/lib/globe-terra-data";
import { luzesPorPais, SEMAFORO_AVISO, SEMAFORO_HEX, SEMAFORO_SIMBOLO, type Semaforo } from "@/services/radar/region-light";

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const LOOKS: { id: GlobeLook; label: string }[] = [{ id: "terra", label: "Terra" }, { id: "noite", label: "Noite" }, { id: "prata", label: "Prata" }];

export default function RadarGlobeTerra(props: {
  points: GlobePoint[]; countries: Array<CountryRef & { iso_num?: string | null }>; pulseKeys: Set<string>; runningCollections: number; demo: boolean; now: Date;
  reduced: boolean; selectedIso: string | null; onSelectCountry: (iso: string | null) => void; fallback: ReactNode;
  estadoLuzes?: { uf: string; intensidade: number }[]; selectedUf?: string | null; onSelectUf?: (uf: string | null) => void;
}) {
  const [ufFeats, setUfFeats] = useState<{ uf: string; geometry: unknown }[] | null>(null);
  useEffect(() => { if (props.selectedIso !== "BR" || ufFeats) return; let on = true;
    void fetch("/mapas/br-uf.json").then((r) => r.ok ? r.json() : null).then((j) => { if (on && j) setUfFeats(j.features.map((f: { properties: { uf: string }; geometry: unknown }) => ({ uf: f.properties.uf, geometry: f.geometry }))); }).catch(() => undefined);
    return () => { on = false; }; }, [props.selectedIso, ufFeats]);
  const [look, setLook] = useState<GlobeLook>("terra");
  const [tex, setTex] = useState<LoadedTextures | null>(null);
  const [semWebGL, setSemWebGL] = useState(false);
  useEffect(() => { let on = true; void loadGlobeTextures().then((t) => { if (on) setTex(t); }); return () => { on = false; }; }, []);
  const feats = usePaisFeatures(props.countries, true);
  const data = useGlobeTerraData({ points: props.points, pulseKeys: props.pulseKeys, runningCollections: props.runningCollections, demo: props.demo, now: props.now });

  const paises: Pais[] = useMemo(() => (feats.data?.features ?? []).map((f) => ({ id: f.id ?? undefined, properties: { name: f.nome ?? f.nomeMapa }, geometry: f.geometry })), [feats.data]);
  const isoByNum = useMemo(() => new Map((feats.data?.features ?? []).filter((f) => f.id && f.iso2).map((f) => [f.id as string, f.iso2 as string])), [feats.data]);
  const numByIso = useMemo(() => new Map([...isoByNum].map(([n, i]) => [i, n])), [isoByNum]);
  const pontos: Ponto[] = useMemo(() => data.pontos.map((p) => ({ iso2: p.iso2, lat: p.lat, lng: p.lng, valor: p.valor, tendencia: p.tendencia, frescorMin: p.frescorMin ?? 99999, rotulo: p.rotulo })), [data.pontos]);

  const luzes = useMemo(() => luzesPorPais(props.points, props.now), [props.points, props.now]);
  const luzesGlobo = useMemo(() => luzes.filter((l) => l.cor !== "cinza" && numByIso.get(l.iso2)).map((l) => ({ paisId: numByIso.get(l.iso2)!, hex: SEMAFORO_HEX[l.cor], intensidade: l.intensidade })), [luzes, numByIso]);

  const brNum = numByIso.get("BR");
  const estados = useMemo(() => props.selectedIso === "BR" && ufFeats && brNum ? { paisId: brNum, features: ufFeats, luzes: props.estadoLuzes ?? [], selecionado: props.selectedUf ?? null } : undefined,
    [props.selectedIso, ufFeats, brNum, props.estadoLuzes, props.selectedUf]);

  if (semWebGL || !tex || feats.isLoading) {
    return semWebGL ? <>{props.fallback}</> : <div className="flex aspect-square max-h-[680px] w-full items-center justify-center" aria-busy><div className="h-3/4 w-3/4 animate-pulse rounded-full border border-radar-line" /></div>;
  }
  return (
    <Boundary fallback={props.fallback}>
      <div className="relative aspect-square max-h-[680px] w-full" data-globe="terra-real">
        <GlobeTerraReal
          luzes={luzesGlobo} pontos={pontos} arcos={data.arcos} pulsos={data.pulsos} paises={paises} modo={look} varrendo={data.varrendo && !props.reduced}
          texturaDia={tex.dia ?? undefined} texturaNoite={tex.noite ?? undefined} texturaAgua={tex.agua ?? undefined}
          qualidade={props.reduced ? "reduzido" : "completo"} selecionado={props.selectedIso ? numByIso.get(props.selectedIso) ?? null : null}
          onPais={(p) => props.onSelectCountry(p ? isoByNum.get(p.id) ?? null : null)} onPonto={(p) => props.onSelectCountry(p.iso2)} onSemWebGL={() => setSemWebGL(true)}
          estados={estados} onEstado={props.onSelectUf}
        />
        <div className="absolute bottom-12 right-2 max-w-[220px] border border-radar-line bg-radar-bg/80 p-2 text-[10px] text-radar-muted" aria-label="Legenda do semáforo">
          <p className="mb-1 font-semibold text-radar-silver-bright">Semáforo · ESTIMADO</p>
          {(["verde", "amarelo", "vermelho", "cinza"] as Semaforo[]).map((c) => (
            <p key={c} className="flex items-center gap-1"><span aria-hidden className="inline-block h-2 w-3" style={{ background: SEMAFORO_HEX[c] }} />{SEMAFORO_SIMBOLO[c]} {{ verde: "Vale (≥2 sinais a favor)", amarelo: "Atenção (1 sinal, misto ou velho)", vermelho: "Não vale (sinal contra medido)", cinza: "Sem dado" }[c]}</p>
          ))}
          <p className="mt-1">Brilho = quanto dado existe. Precisão: país; Brasil por estado (procura Google Ads, prata).</p>
          <p className="mt-1 italic">{SEMAFORO_AVISO}</p>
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
