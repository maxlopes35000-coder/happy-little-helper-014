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

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const LOOKS: { id: GlobeLook; label: string }[] = [{ id: "terra", label: "Terra" }, { id: "noite", label: "Noite" }, { id: "prata", label: "Prata" }];

export default function RadarGlobeTerra(props: {
  points: GlobePoint[]; countries: Array<CountryRef & { iso_num?: string | null }>; pulseKeys: Set<string>; runningCollections: number; demo: boolean; now: Date;
  reduced: boolean; selectedIso: string | null; onSelectCountry: (iso: string | null) => void; fallback: ReactNode;
}) {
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

  if (semWebGL || !tex || feats.isLoading) {
    return semWebGL ? <>{props.fallback}</> : <div className="flex aspect-square max-h-[680px] w-full items-center justify-center" aria-busy><div className="h-3/4 w-3/4 animate-pulse rounded-full border border-radar-line" /></div>;
  }
  return (
    <Boundary fallback={props.fallback}>
      <div className="relative aspect-square max-h-[680px] w-full" data-globe="terra-real">
        <GlobeTerraReal
          pontos={pontos} arcos={data.arcos} pulsos={data.pulsos} paises={paises} modo={look} varrendo={data.varrendo && !props.reduced}
          texturaDia={tex.dia ?? undefined} texturaNoite={tex.noite ?? undefined} texturaAgua={tex.agua ?? undefined}
          qualidade={props.reduced ? "reduzido" : "completo"} selecionado={props.selectedIso ? numByIso.get(props.selectedIso) ?? null : null}
          onPais={(p) => props.onSelectCountry(p ? isoByNum.get(p.id) ?? null : null)} onPonto={(p) => props.onSelectCountry(p.iso2)} onSemWebGL={() => setSemWebGL(true)}
        />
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
