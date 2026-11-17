/**
 * 3D globe (three.js via react-globe.gl). Browser-only: imported with React.lazy after hydration.
 * Dotted land, silver atmosphere, drag/zoom/click. Points come only from real rows (or marked demo points).
 * Animation pauses off-screen and in hidden tabs; auto-rotation only in "Completo" mode and without reduced motion.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import { MeshPhongMaterial, Color } from "three";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { GlobePoint, PerformanceMode } from "@/services/radar/globe-points";
import { ISO_NUMERIC_TO_ALPHA2 } from "@/services/radar/iso-numeric";
import { escapeHtml, pointHex, readRadarPalette, withAlpha } from "./radar-palette";

/** Small visual offset so layers of the same country don't hide each other (positions in the data stay exact). */
const LAYER_OFFSET: Record<GlobePoint["layer"], [number, number]> = {
  ofertas: [0, 0], datas: [1.4, -1.4], interesse: [-1.4, 1.4], video: [1.4, 1.4], busca: [-1.4, -1.4], anuncios: [0, 2], vendas: [0, -2], renda: [2, 0], internet: [-2, 0],
};

const HEX_SKIP = new Set(["408"]);

type CountryFeature = { type: "Feature"; id?: string | number; properties: { name?: string }; geometry: unknown };

export type RadarGlobe3DProps = {
  points: GlobePoint[];
  mode: PerformanceMode;
  reducedMotion: boolean;
  selectedIso: string | null;
  onSelectCountry: (iso2: string) => void;
  /** F5: keys of points whose data arrived in the last minutes — they pulse (never demo, never old data). */
  pulseKeys?: Set<string>;
};

export default function RadarGlobe3D({ points, mode, reducedMotion, selectedIso, onSelectCountry, pulseKeys }: RadarGlobe3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hovered, setHovered] = useState<string | null>(null);
  const palette = useMemo(() => readRadarPalette(), []);

  const features = useMemo(() => {
    const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const fc = feature(topo, topo.objects.countries) as unknown as { features: CountryFeature[] };
    return fc.features.map((f) => ({ ...f, iso2: ISO_NUMERIC_TO_ALPHA2[String(f.id ?? "").padStart(3, "0")] ?? null }));
  }, []);

  // h3 cannot tile a few malformed 110m shapes (verified: North Korea, id 408); they stay clickable, just without dots.
  const dotFeatures = useMemo(() => features.filter((f) => !HEX_SKIP.has(String(f.id ?? ""))), [features]);

  const material = useMemo(() => new MeshPhongMaterial({ color: new Color(palette.surface), emissive: new Color(palette.bg), emissiveIntensity: 0.6, shininess: 6, transparent: false }), [palette]);

  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const apply = (width: number) => { const w = Math.max(240, Math.floor(width)); setSize({ w, h: Math.min(w, 680) }); };
    apply(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => apply(entry!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Controls: auto-rotation only in full mode, never with reduced motion.
  useEffect(() => {
    const g = globeRef.current; if (!g) return;
    const controls = g.controls() as unknown as { autoRotate: boolean; autoRotateSpeed: number; enableDamping: boolean; minDistance: number; maxDistance: number };
    controls.autoRotate = mode === "completo" && !reducedMotion && !selectedIso;
    controls.autoRotateSpeed = 0.35;
    controls.enableDamping = true;
    controls.minDistance = 140;
    controls.maxDistance = 520;
  }, [mode, reducedMotion, selectedIso, size.w]);

  // Battery: pause rendering off-screen or with the tab hidden.
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    let onScreen = true;
    const sync = () => {
      const g = globeRef.current; if (!g) return;
      if (onScreen && document.visibilityState === "visible") g.resumeAnimation(); else g.pauseAnimation();
    };
    const io = new IntersectionObserver(([e]) => { onScreen = Boolean(e?.isIntersecting); sync(); });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  useEffect(() => {
    if (!selectedIso) return;
    const p = points.find((x) => x.iso2 === selectedIso);
    if (p) globeRef.current?.pointOfView({ lat: p.lat, lng: p.lng, altitude: 1.9 }, reducedMotion ? 0 : 900);
  }, [selectedIso, points, reducedMotion]);

  // Pulses only in full mode and without reduced motion; capped so a big collection never floods the GPU.
  const rings = useMemo(() => (mode === "completo" && !reducedMotion && pulseKeys?.size ? points.filter((p) => pulseKeys.has(p.key)).slice(0, 40) : []), [points, pulseKeys, mode, reducedMotion]);

  const onReady = () => {
    globeRef.current?.pointOfView({ lat: -8, lng: -40, altitude: 2.3 }, 0);
  };

  return (
    <div ref={wrapRef} className="relative w-full min-w-0 overflow-hidden" style={{ height: size.h || undefined, aspectRatio: size.h ? undefined : "1 / 1" }}>
      {size.w ? <Globe
        ref={globeRef}
        width={size.w}
        height={size.h}
        backgroundColor="rgba(0,0,0,0)"
        globeMaterial={material}
        showAtmosphere={mode === "completo"}
        atmosphereColor={palette.silver}
        atmosphereAltitude={0.17}
        animateIn={!reducedMotion}
        onGlobeReady={onReady}
        hexPolygonsData={dotFeatures}
        hexPolygonResolution={mode === "completo" ? 3 : 2}
        hexPolygonMargin={0.62}
        hexPolygonUseDots
        hexPolygonAltitude={0.004}
        hexPolygonColor={() => withAlpha(palette.silver, 0.62)}
        polygonsData={features}
        polygonAltitude={(f: object) => ((f as { iso2: string | null }).iso2 === selectedIso ? 0.012 : 0.006)}
        polygonCapColor={(f: object) => {
          const iso = (f as { iso2: string | null }).iso2;
          return iso && iso === selectedIso ? withAlpha(palette.silver, 0.22) : iso && iso === hovered ? withAlpha(palette.silver, 0.1) : "rgba(0,0,0,0)";
        }}
        polygonSideColor={() => "rgba(0,0,0,0)"}
        polygonStrokeColor={(f: object) => ((f as { iso2: string | null }).iso2 === selectedIso ? withAlpha(palette.silverBright, 0.8) : withAlpha(palette.silver, 0.12))}
        polygonsTransitionDuration={0}
        polygonLabel={(f: object) => `<div style="font:12px Inter,sans-serif;color:${palette.silverBright};background:${withAlpha(palette.bg, 0.9)};padding:4px 8px;border:1px solid ${withAlpha(palette.silver, 0.25)}">${escapeHtml((f as CountryFeature).properties.name ?? "")}</div>`}
        onPolygonHover={(f: object | null) => setHovered((f as { iso2: string | null } | null)?.iso2 ?? null)}
        onPolygonClick={(f: object) => { const iso = (f as { iso2: string | null }).iso2; if (iso) onSelectCountry(iso); }}
        pointsData={points}
        pointLat={(p: object) => (p as GlobePoint).lat + LAYER_OFFSET[(p as GlobePoint).layer][0]}
        pointLng={(p: object) => (p as GlobePoint).lng + LAYER_OFFSET[(p as GlobePoint).layer][1]}
        pointAltitude={(p: object) => 0.01 + (p as GlobePoint).size * (mode === "completo" ? 0.07 : 0.04)}
        pointRadius={(p: object) => 0.22 + (p as GlobePoint).size * 0.38}
        pointColor={(p: object) => { const g = p as GlobePoint; return withAlpha(pointHex(g.color, palette), 0.35 + 0.65 * g.brightness); }}
        pointsMerge={false}
        pointsTransitionDuration={reducedMotion ? 0 : 600}
        pointLabel={(p: object) => {
          const g = p as GlobePoint;
          return `<div style="font:12px Inter,sans-serif;color:${palette.silverBright};background:${withAlpha(palette.bg, 0.92)};padding:6px 9px;border:1px solid ${withAlpha(palette.silver, 0.3)}"><b>${escapeHtml(g.name)}</b><br/>${escapeHtml(g.label)}${g.demo ? "<br/><span style=\"color:" + palette.attention + "\">DEMONSTRAÇÃO</span>" : ""}</div>`;
        }}
        onPointClick={(p: object) => onSelectCountry((p as GlobePoint).iso2)}
        arcsData={[]}
        ringsData={rings}
        ringLat={(p: object) => (p as GlobePoint).lat + LAYER_OFFSET[(p as GlobePoint).layer][0]}
        ringLng={(p: object) => (p as GlobePoint).lng + LAYER_OFFSET[(p as GlobePoint).layer][1]}
        ringColor={(p: object) => { const hex = pointHex((p as GlobePoint).color, palette); return (t: number) => withAlpha(hex, Math.max(0, 0.8 * (1 - t))); }}
        ringMaxRadius={3.2}
        ringPropagationSpeed={1.6}
        ringRepeatPeriod={1400}
      /> : null}
    </div>
  );
}
