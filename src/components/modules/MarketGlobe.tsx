import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Rotate3D, X, ZoomIn, ZoomOut } from "lucide-react";
import { MarketOpportunityPanel } from "./MarketOpportunityPanel";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { PUBLIC_MARKET_SNAPSHOT, rankMarketOpportunities } from "../../services/ninja-market-opportunity";
import type { GeoDemandPoint } from "../../services/global-intelligence/geo-demand-index";
import { SOURCE_LABEL, type MarketSource } from "../../services/global-intelligence/types";
import { CENTROIDS, HEAT_LABEL, countUnplaced, countryName, filterGlobeCountries, sourcesIn, toGlobeCountries } from "../../services/radar-globe";
import type { HeatBand } from "../../services/radar-overview";

/** geoDemand comes precomputed from geo_demand_index (scheduled engine) — the globe never recalculates it. */
type Props = { opportunities?: MarketOpportunity[]; geoDemand?: GeoDemandPoint[] };
type Vec3 = [number, number, number];

const latLon = (lat: number, lon: number): Vec3 => {
  const p = (lat * Math.PI) / 180, t = (lon * Math.PI) / 180;
  return [Math.cos(p) * Math.cos(t), Math.sin(p), Math.cos(p) * Math.sin(t)];
};

const project = (v: Vec3, rotation: number, zoom: number, size: number) => {
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  const q: Vec3 = [v[0] * cos - v[2] * sin, v[1], v[0] * sin + v[2] * cos];
  const depth = q[2] + 2.8;
  const scale = (size * 0.34 * zoom) / depth;
  return { x: size / 2 + q[0] * scale, y: size / 2 - q[1] * scale, visible: q[2] > -0.12 };
};

const globeLines = () => {
  const out: number[] = [], line = (a: Vec3, b: Vec3) => out.push(...a, ...b);
  for (let lat = -75; lat <= 75; lat += 15) {
    let prev = latLon(lat, -180);
    for (let lon = -175; lon <= 180; lon += 5) { const next = latLon(lat, lon); line(prev, next); prev = next; }
  }
  for (let lon = -180; lon < 180; lon += 15) {
    let prev = latLon(-90, lon);
    for (let lat = -85; lat <= 90; lat += 5) { const next = latLon(lat, lon); line(prev, next); prev = next; }
  }
  return new Float32Array(out);
};

function createProgram(gl: WebGLRenderingContext) {
  const vs = `attribute vec3 p; uniform float r; uniform float z; uniform float ps; varying float d;
    void main(){float c=cos(r),s=sin(r);vec3 q=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);
    float k=1.0/(q.z+2.8);gl_Position=vec4(q.x*k*z*1.8,q.y*k*z*1.8,q.z/2.8,1.0);gl_PointSize=ps;d=q.z;}`;
  const fs = `precision mediump float;uniform vec4 color;varying float d;
    void main(){float a=smoothstep(-1.0,.8,d);gl_FragColor=vec4(color.rgb,color.a*(.18+.82*a));}`;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type); if (!s) throw new Error("shader_create_failed");
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader_compile_failed");
    return s;
  };
  const p = gl.createProgram(); if (!p) throw new Error("program_create_failed");
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program_link_failed");
  return p;
}

export function MarketGlobe({ opportunities = PUBLIC_MARKET_SNAPSHOT, geoDemand = [] }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState<MarketOpportunity | null>(null);
  const [selectedGeo, setSelectedGeo] = useState<GeoDemandPoint | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [webgl, setWebgl] = useState(true);
  const rotationRef = useRef(0);
  const zoomRef = useRef(1);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  rotationRef.current = rotation;
  zoomRef.current = zoom;
  const ranked = useMemo(() => rankMarketOpportunities(opportunities), [opportunities]);
  const [bandFilter, setBandFilter] = useState<HeatBand | "todas">("todas");
  const [sourceFilter, setSourceFilter] = useState<string>("todas");
  const allCountries = useMemo(() => toGlobeCountries(geoDemand), [geoDemand]);
  const sources = useMemo(() => sourcesIn(allCountries), [allCountries]);
  const shownCountries = useMemo(() => filterGlobeCountries(allCountries, { band: bandFilter, source: sourceFilter }), [allCountries, bandFilter, sourceFilter]);
  const geoPoints = useMemo(() => shownCountries.filter((g) => g.placed), [shownCountries]);
  const unplaced = countUnplaced(allCountries);
  const evidence = useMemo(() => opportunities.reduce((s, x) => { s[x.evidenceStatus] += 1; return s; }, { observed: allCountries.length, estimated: 0, demo: 0 }), [opportunities, allCountries.length]);

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const dx = event.clientX - lastPointerRef.current.x;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    rotationRef.current += dx * 0.008;
    setRotation(rotationRef.current);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!ranked.length && !geoPoints.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height);
    const ox = (rect.width - size) / 2;
    const oy = (rect.height - size) / 2;
    const x = event.clientX - rect.left - ox;
    const y = event.clientY - rect.top - oy;
    let closest: { item: MarketOpportunity | GeoDemandPoint; distance: number } | null = null;
    for (const item of [...ranked, ...geoPoints]) {
      const coords = CENTROIDS[item.countryCode];
      if (!coords) continue;
      const point = project(latLon(coords[0], coords[1]), rotationRef.current, zoomRef.current, size);
      const distance = Math.hypot(x - point.x, y - point.y);
      if (point.visible && distance < 30 && (!closest || distance < closest.distance)) closest = { item, distance };
    }
    if (!closest) return;
    if ("intensity" in closest.item) setSelectedGeo(closest.item);
    else setSelected(closest.item);
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "high-performance" });
    if (!gl) { setWebgl(false); return; }
    let p: WebGLProgram;
    try { p = createProgram(gl); } catch { setWebgl(false); return; }
    const lines = globeLines(), lineBuffer = gl.createBuffer(), markerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer); gl.bufferData(gl.ARRAY_BUFFER, lines, gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(p, "p"), r = gl.getUniformLocation(p, "r"), z = gl.getUniformLocation(p, "z"), ps = gl.getUniformLocation(p, "ps"), color = gl.getUniformLocation(p, "color");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Precomputed per-country intensity (0-100) drives brightness and size; no live recalculation.
    const geoMarkers = geoPoints.map((g) => { const c = CENTROIDS[g.countryCode]!; return { v: latLon(c[0], c[1]), k: Math.max(0, Math.min(100, g.intensity)) / 100 }; });
    let frame = 0, last = performance.now();
    const resize = () => { const b = canvas.getBoundingClientRect(); canvas.width = Math.max(1, Math.floor(b.width * dpr)); canvas.height = Math.max(1, Math.floor(b.height * dpr)); gl.viewport(0, 0, canvas.width, canvas.height); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(canvas);
    const draw = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      if (!reduced) rotationRef.current += dt * 0.00008;
      gl.clearColor(.025, .02, .02, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(p);
      gl.uniform1f(r, rotationRef.current); gl.uniform1f(z, zoomRef.current); gl.uniform1f(ps, 6 * dpr); gl.enableVertexAttribArray(attr);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer); gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 0, 0); gl.uniform4f(color, 1, .12, .25, .5); gl.drawArrays(gl.LINES, 0, lines.length / 3);
      const points: number[] = []; for (const item of ranked) { const c = CENTROIDS[item.countryCode]; if (c) points.push(...latLon(c[0], c[1])); }
      gl.bindBuffer(gl.ARRAY_BUFFER, markerBuffer);
      if (points.length) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 0, 0); gl.uniform4f(color, 1, .18, .35, 1); gl.drawArrays(gl.POINTS, 0, points.length / 3); }
      const pulse = reduced ? 1 : 0.85 + 0.15 * Math.sin(now / 420);
      for (const m of geoMarkers) {
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 0, 0);
        gl.uniform1f(ps, (14 + 22 * m.k) * dpr * pulse); gl.uniform4f(color, 1, .1, .24, .12 + .2 * m.k); gl.drawArrays(gl.POINTS, 0, 1);
        gl.uniform1f(ps, (5 + 7 * m.k) * dpr); gl.uniform4f(color, 1, .2 + .3 * m.k, .3, .45 + .55 * m.k); gl.drawArrays(gl.POINTS, 0, 1);
      }
      frame = running ? requestAnimationFrame(draw) : 0;
    };
    // Save battery: stop drawing while the globe is off screen or the tab is hidden.
    let running = true, onScreen = true;
    const sync = () => {
      const should = onScreen && document.visibilityState === "visible";
      if (should && !running) { running = true; last = performance.now(); frame = requestAnimationFrame(draw); }
      else if (!should && running) { running = false; cancelAnimationFrame(frame); }
    };
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => { onScreen = Boolean(entry?.isIntersecting); sync(); }) : null;
    io?.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    frame = requestAnimationFrame(draw);
    return () => { running = false; cancelAnimationFrame(frame); io?.disconnect(); document.removeEventListener("visibilitychange", sync); ro.disconnect(); gl.deleteBuffer(lineBuffer); gl.deleteBuffer(markerBuffer); gl.deleteProgram(p); };
  }, [ranked, geoPoints]);

  const totalSignals = ranked.length + allCountries.length;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-red-400/20 bg-[#0A0505] p-5" aria-label="NINJA Market Radar">
      <div className="flex items-center justify-between gap-4">
        <div><p className="text-[10px] tracking-[.22em] text-red-300">NINJA MARKET RADAR</p><h2 className="mt-1 text-xl font-semibold text-white">Globo de inteligência global</h2><p className="mt-1 text-xs text-slate-500">{webgl ? "WebGL 3D • intensidade pré-calculada pelo motor" : "WebGL indisponível • fallback seguro"}</p></div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-full bg-red-400" />{totalSignals} {allCountries.length ? "países com demanda" : "sinais"}<Globe2 className="ml-2 text-red-300" /></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px]"><span className="rounded-full border border-emerald-400/20 px-2 py-1 text-emerald-300">OBSERVED {evidence.observed}</span><span className="rounded-full border border-amber-400/20 px-2 py-1 text-amber-300">ESTIMATED {evidence.estimated}</span><span className="rounded-full border border-white/10 px-2 py-1 text-slate-400">DEMO {evidence.demo}</span></div>
      <div className="relative mx-auto mt-5 aspect-square max-w-[620px]"><canvas
          ref={canvasRef}
          className="h-full w-full cursor-grab touch-none rounded-full active:cursor-grabbing"
          role="img"
          aria-label="Globo 3D WebGL com a demanda por país calculada pelo motor de inteligência. Arraste para girar e toque em um país para ver detalhes."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={handleCanvasClick}
        />
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2" role="group" aria-label="Controles do globo">
          <button type="button" aria-label="Aumentar zoom" onClick={() => setZoom(v => Math.min(1.35, v + .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomIn size={16} /></button>
          <button type="button" aria-label="Reduzir zoom" onClick={() => setZoom(v => Math.max(.8, v - .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomOut size={16} /></button>
          <button type="button" aria-label="Resetar globo" onClick={() => { setRotation(0); setZoom(1); }} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><Rotate3D size={16} /></button>
        </div>
        {selectedGeo ? (
          <div className="absolute left-3 top-3 w-60 rounded-xl border border-red-300/25 bg-black/85 p-4 text-xs text-slate-300 backdrop-blur" role="dialog" aria-label={`Demanda em ${countryName(selectedGeo.countryCode)}`}>
            <div className="flex items-center justify-between"><span className="font-semibold tracking-wide text-red-200">{countryName(selectedGeo.countryCode)} <span className="font-mono text-[10px] text-red-300/70">{selectedGeo.countryCode}</span></span><button type="button" aria-label="Fechar" onClick={() => setSelectedGeo(null)} className="text-slate-400 hover:text-white"><X size={14} /></button></div>
            <p className="mt-2 text-2xl font-semibold text-white">{selectedGeo.intensity.toFixed(0)}<span className="ml-1 text-xs text-slate-500">/100</span></p>
            <p className="mt-1">{HEAT_LABEL[toGlobeCountries([selectedGeo])[0]!.band]} · {selectedGeo.offers} oferta(s) com sinal neste país</p>
            <p className="mt-1 text-slate-400">Fontes: {selectedGeo.sources.map((s) => SOURCE_LABEL[s as MarketSource] ?? s).join(", ")}</p>
          </div>
        ) : null}
      </div>
      {allCountries.length ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400" role="group" aria-label="Filtros do globo">
            <label className="flex items-center gap-2">Faixa
              <select value={bandFilter} onChange={(e) => setBandFilter(e.target.value as HeatBand | "todas")} className="rounded-lg border border-white/10 bg-black/50 px-2 py-1 text-slate-200">
                <option value="todas">Todas</option>
                {(Object.keys(HEAT_LABEL) as HeatBand[]).map((b) => <option key={b} value={b}>{HEAT_LABEL[b]}</option>)}
              </select>
            </label>
            {sources.length ? (
              <label className="flex items-center gap-2">Fonte
                <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="rounded-lg border border-white/10 bg-black/50 px-2 py-1 text-slate-200">
                  <option value="todas">Todas</option>
                  {sources.map((src) => <option key={src} value={src}>{SOURCE_LABEL[src as MarketSource] ?? src}</option>)}
                </select>
              </label>
            ) : null}
            <span className="text-slate-500">{shownCountries.length} de {allCountries.length} países</span>
            {bandFilter !== "todas" || sourceFilter !== "todas" ? <button type="button" onClick={() => { setBandFilter("todas"); setSourceFilter("todas"); }} className="underline hover:text-white">Limpar filtros</button> : null}
          </div>
          {unplaced ? <p className="text-[11px] text-amber-300/80" role="status">{unplaced} país(es) têm índice mas ainda não têm posição no globo; aparecem só na lista abaixo.</p> : null}
          {shownCountries.length ? (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Demanda por país (alternativa em lista ao globo 3D)">
              {shownCountries.map((g) => (
                <li key={g.countryCode}>
                  <button type="button" onClick={() => setSelectedGeo(g)} className="w-full rounded-lg border border-white/8 bg-black/30 p-2 text-left text-[11px] text-slate-300 hover:border-red-300/30">
                    <div className="flex justify-between gap-2"><span><span className="font-mono text-red-200">{g.countryCode}</span> {countryName(g.countryCode)}</span><span>{g.intensity.toFixed(0)}/100</span></div>
                    <div className="mt-1 h-1 rounded-full bg-white/5"><div className="h-1 rounded-full bg-red-400" style={{ width: `${Math.max(2, g.intensity)}%` }} /></div>
                    <p className="mt-1 text-[10px] text-slate-500">{HEAT_LABEL[g.band]}{g.placed ? "" : " · sem posição no globo"}</p>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-slate-500" role="status">Nenhum país nesta combinação de filtros.</p>}
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-white/8 pt-4 text-[10px] text-slate-500"><span>OBSERVED = fonte conectada • ESTIMATED/DEMO = não operacional</span><span>Brilho = índice de demanda pré-calculado por país.</span></div>
      {!webgl && allCountries.length ? <p className="mt-3 text-xs text-amber-300/80" role="status">O globo 3D não abriu neste aparelho. Os mesmos dados estão na lista de países acima.</p> : null}
      {!totalSignals && <p className="py-8 text-center text-sm text-slate-500" role="status">Dados insuficientes — conecte fontes de mercado para exibir sinais reais.</p>}
      {selected && <MarketOpportunityPanel opportunity={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
