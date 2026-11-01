/** 2D map used ONLY when the device really has no WebGL (or the 3D globe is turned off). Same points, same rules. */
import { useMemo } from "react";
import type { CountryRef, GlobePoint } from "@/services/radar/globe-points";
import { pointHex, readRadarPalette, withAlpha } from "./radar-palette";

const x = (lng: number) => lng + 180;
const y = (lat: number) => 90 - lat;

export function RadarGlobe2D({ points, countries, selectedIso, onSelectCountry }: { points: GlobePoint[]; countries: CountryRef[]; selectedIso: string | null; onSelectCountry: (iso2: string) => void }) {
  const palette = useMemo(() => readRadarPalette(), []);
  return (
    <svg viewBox="0 0 360 180" className="h-auto w-full" role="img" aria-label="Mapa plano dos países com os sinais do Radar">
      <rect x="0" y="0" width="360" height="180" fill={palette.bg} />
      {Array.from({ length: 11 }, (_, i) => <line key={`lat${i}`} x1="0" x2="360" y1={i * 18} y2={i * 18} stroke={withAlpha(palette.silver, 0.06)} strokeWidth="0.3" />)}
      {Array.from({ length: 13 }, (_, i) => <line key={`lng${i}`} y1="0" y2="180" x1={i * 30} x2={i * 30} stroke={withAlpha(palette.silver, 0.06)} strokeWidth="0.3" />)}
      {countries.map((c) => <circle key={c.iso2} cx={x(c.lng)} cy={y(c.lat)} r={c.iso2 === selectedIso ? 1.8 : 0.9} fill={withAlpha(palette.silver, c.iso2 === selectedIso ? 0.9 : 0.25)} onClick={() => onSelectCountry(c.iso2)} className="cursor-pointer"><title>{c.name_pt}</title></circle>)}
      {points.map((p) => (
        <circle key={p.key} cx={x(p.lng)} cy={y(p.lat)} r={1.6 + p.size * 3} fill={withAlpha(pointHex(p.color, palette), 0.3 + 0.6 * p.brightness)} stroke={withAlpha(palette.silverBright, 0.5)} strokeWidth="0.3" onClick={() => onSelectCountry(p.iso2)} className="cursor-pointer">
          <title>{`${p.name}: ${p.label}`}</title>
        </circle>
      ))}
    </svg>
  );
}
