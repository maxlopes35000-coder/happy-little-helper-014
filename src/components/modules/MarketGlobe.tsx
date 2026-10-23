import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Rotate3D, X, ZoomIn, ZoomOut } from "lucide-react";
import { MarketOpportunityPanel } from "./MarketOpportunityPanel";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { PUBLIC_MARKET_SNAPSHOT, rankMarketOpportunities } from "../../services/ninja-market-opportunity";
import type { GeoDemandPoint } from "../../services/global-intelligence/geo-demand-index";
import { SOURCE_LABEL, type MarketSource } from "../../services/global-intelligence/types";

/** geoDemand comes precomputed from geo_demand_index (scheduled engine) — the globe never recalculates it. */
type Props = { opportunities?: MarketOpportunity[]; geoDemand?: GeoDemandPoint[] };
type Vec3 = [number, number, number];

const CENTROIDS: Record<string, [number, number]> = {
  BR: [-10, -52], PT: [39.5, -8], US: [38, -97], CA: [56, -106],
  MX: [23, -102], ES: [40, -4], FR: [46, 2], DE: [51, 10], GB: [55, -3],
  AR: [-34, -64], CL: [-30, -71], CO: [4, -73], PE: [-10, -76], IT: [42.8, 12.8],
  NL: [52.1, 5.3], AU: [-25, 134], IN: [22, 79], JP: [36, 138], ZA: [-29, 24],
  NG: [9, 8], AO: [-12.5, 18.5], MZ: [-18, 35], IE: [53, -8], BE: [50.8, 4.5],
};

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
  const geoPoints = useMemo(() => geoDemand.filter((g) => CENTROIDS[g.countryCode]), [geoDemand]);
  const evidence = useMemo(() => opportunities.reduce((s, x) => { s[x.evidenceStatus] += 1; return s; }, { observed: geoPoints.length, estimated: 0, demo: 0 }), [opportunities, geoPoints.length]);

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
    if (!ranked.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height);
    const ox = (rect.width - size) / 2;
    const oy = (rect.height - size) / 2;
    const x = event.clientX - rect.left - ox;
    const y = event.clientY - rect.top - oy;
    let closest: { item: MarketOpportunity; distance: number } | null = null;
    for (const item of ranked) {
      const coords = CENTROIDS[item.countryCode];
      if (!coords) continue;
      const point = project(latLon(coords[0], coords[1]), rotationRef.current, zoomRef.current, size);
      const distance = Math.hypot(x - point.x, y - point.y);
      if (point.visible && distance < 30 && (!closest || distance < closest.distance)) closest = { item, distance };
    }
    if (closest) setSelected(closest.item);
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "high-performance" });
    if (!gl) { setWebgl(false); return; }
    let p: WebGLProgram;
    try { p = createProgram(gl); } catch { setWebgl(false); return; }
    const lines = globeLines(), lineBuffer = gl.createBuffer(), markerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer); gl.bufferData(gl.ARRAY_BUFFER, lines, gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(p, "p"), r = gl.getUniformLocation(p, "r"), z = gl.getUniformLocation(p, "z"), color = gl.getUniformLocation(p, "color");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, last = performance.now();
    const resize = () => { const d = Math.min(window.devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect(); canvas.width = Math.max(1, Math.floor(b.width * d)); canvas.height = Math.max(1, Math.floor(b.height * d)); gl.viewport(0, 0, canvas.width, canvas.height); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(canvas);
    const draw = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      if (!reduced) rotationRef.current += dt * 0.00008;
      gl.clearColor(.025, .02, .02, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(p);
      gl.uniform1f(r, rotationRef.current); gl.uniform1f(z, zoomRef.current); gl.enableVertexAttribArray(attr);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer); gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 0, 0); gl.uniform4f(color, 1, .12, .25, .5); gl.drawArrays(gl.LINES, 0, lines.length / 3);
      const points: number[] = []; for (const item of ranked) { const c = CENTROIDS[item.countryCode]; if (c) points.push(...latLon(c[0], c[1])); }
      gl.bindBuffer(gl.ARRAY_BUFFER, markerBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 0, 0); gl.uniform4f(color, 1, .18, .35, 1); gl.drawArrays(gl.POINTS, 0, points.length / 3);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); gl.deleteBuffer(lineBuffer); gl.deleteBuffer(markerBuffer); gl.deleteProgram(p); };
  }, [ranked]);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-red-400/20 bg-[#0A0505] p-5" aria-label="NINJA Market Radar">
      <div className="flex items-center justify-between gap-4">
        <div><p className="text-[10px] tracking-[.22em] text-red-300">NINJA MARKET RADAR</p><h2 className="mt-1 text-xl font-semibold text-white">Globo de inteligência global</h2><p className="mt-1 text-xs text-slate-500">{webgl ? "WebGL 3D • renderização em tempo real" : "WebGL indisponível • fallback seguro"}</p></div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-full bg-red-400" />{ranked.length} sinais<Globe2 className="ml-2 text-red-300" /></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px]"><span className="rounded-full border border-emerald-400/20 px-2 py-1 text-emerald-300">OBSERVED {evidence.observed}</span><span className="rounded-full border border-amber-400/20 px-2 py-1 text-amber-300">ESTIMATED {evidence.estimated}</span><span className="rounded-full border border-white/10 px-2 py-1 text-slate-400">DEMO {evidence.demo}</span></div>
      <div className="relative mx-auto mt-5 aspect-square max-w-[620px]"><canvas
          ref={canvasRef}
          className="h-full w-full cursor-grab touch-none rounded-full active:cursor-grabbing"
          role="img"
          aria-label="Globo 3D WebGL com sinais observados do Market Radar. Arraste para girar e toque em um sinal para selecionar."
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
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-white/8 pt-4 text-[10px] text-slate-500"><span>OBSERVED = fonte conectada • ESTIMATED/DEMO = não operacional</span><span>Sem evidência observada: não renderizar como oportunidade.</span></div>
      {!ranked.length && <p className="py-8 text-center text-sm text-slate-500" role="status">Dados insuficientes — conecte fontes de mercado para exibir sinais reais.</p>}
      {selected && <MarketOpportunityPanel opportunity={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
