import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { IDLE_RESUME_SECONDS, ZOOM_FOCUS, clampZoom } from '@/services/radar/globe-motion';

export type Tend = 'alta' | 'estavel' | 'baixa' | 'atencao';
export type Ponto = { iso2: string; lat: number; lng: number; valor: number; tendencia: Tend; frescorMin: number; rotulo?: undefined | string; hex?: undefined | string; altura?: undefined | number };
export type Arco = { id: string; de: [number, number]; para: [number, number] };           // SÓ eventos reais (venda minha, coleta chegando)
type GeoPosition = [number, number, ...number[]];
type GeoPolygon = GeoPosition[][];
export type GeoGeometry = { type: "Polygon"; coordinates: GeoPolygon } | { type: "MultiPolygon"; coordinates: GeoPolygon[] };

export function isGeoGeometry(value: unknown): value is GeoGeometry {
  if (!value || typeof value !== "object" || !("type" in value) || !("coordinates" in value)) return false;
  const geometry = value as { type: unknown; coordinates: unknown };
  const isPosition = (position: unknown): position is GeoPosition => Array.isArray(position) && position.length >= 2 && typeof position[0] === "number" && typeof position[1] === "number";
  const isRing = (ring: unknown): ring is GeoPosition[] => Array.isArray(ring) && ring.length >= 4 && ring.every(isPosition);
  if (geometry.type === "Polygon") return Array.isArray(geometry.coordinates) && geometry.coordinates.length > 0 && geometry.coordinates.every(isRing);
  if (geometry.type === "MultiPolygon") return Array.isArray(geometry.coordinates) && geometry.coordinates.length > 0 && geometry.coordinates.every((polygon) => Array.isArray(polygon) && polygon.length > 0 && polygon.every(isRing));
  return false;
}
export type Pais = { id?: undefined | string | number; properties: { name: string }; geometry: GeoGeometry };   // feições GeoJSON (world-atlas)
export type Props = {
  pontos: Ponto[]; arcos?: undefined | Arco[]; pulsos?: undefined | string[]; paises?: undefined | Pais[]; modo?: undefined | 'terra' | 'noite' | 'prata'; hora?: undefined | Date; varrendo?: undefined | boolean;
  texturaDia?: undefined | string; texturaNoite?: undefined | string; texturaAgua?: undefined | string; qualidade?: undefined | 'completo' | 'reduzido'; selecionado?: undefined | string | number | null;
  luzes?: undefined | { paisId: string; hex: string; intensidade: number }[];
  calor?: undefined | { lat: number; lng: number; forca: number }[];
  estados?: undefined | { paisId: string; features: { uf: string; geometry: GeoGeometry }[]; luzes: { uf: string; intensidade: number }[]; selecionado: string | null };
  onEstado?: undefined | ((uf: string | null) => void);
  /** F1: natural rotation speed in rad/s (0 = parado). Never tied to page scroll. */
  velocidade?: undefined | number;
  /** F1: thin procedural cloud shell (full quality only). */
  nuvens?: undefined | boolean;
  onPais?: undefined | ((p: { id: string; nome: string; lat: number; lng: number } | null) => void); onPonto?: undefined | ((p: Ponto) => void); onSemWebGL?: undefined | (() => void); className?: undefined | string;
};
export type GlobeHandle = { voarPara: (lat: number, lng: number, aproximar?: boolean) => void; zoom: (fator: number) => void; visaoMundial: () => void };

const D2R = Math.PI / 180;
const ll = (lat: number, lng: number, r = 1) => { const p = (90 - lat) * D2R, t = (lng + 180) * D2R; return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
const deLL = (v: THREE.Vector3): [number, number] => { const r = v.length(); let lng = Math.atan2(v.z, -v.x) / D2R - 180; if (lng < -180) lng += 360; return [90 - Math.acos(v.y / r) / D2R, lng]; };
// Sol pelo horário REAL (UTC): declinação + longitude subsolar. Precisão visual de ~15 min (sem equação do tempo).
export function solUTC(d: Date) {
  const n = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
  const dec = -23.44 * Math.cos((2 * Math.PI / 365) * (n + 10)); const h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  return ll(dec, -(h - 12) * 15, 1);
}

const VS = `varying vec2 vUv; varying vec3 vNL; varying vec3 vNV; void main(){ vUv=uv; vNL=normal; vNV=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FS_TERRA = `uniform sampler2D tDia,tNoite,tAgua,tRelevo; uniform vec3 uSol,uSolV; uniform float uModo,uBrilho,uT,uVarre,uTemAgua,uTemRelevo; varying vec2 vUv; varying vec3 vNL; varying vec3 vNV;
void main(){
  vec3 bm=texture2D(tDia,vUv).rgb; vec3 noite=texture2D(tNoite,vUv).rgb; float agua=texture2D(tAgua,vUv).r*uTemAgua;
  float d=dot(normalize(vNL),normalize(uSol)); float lz=smoothstep(-.10,.22,d); float lb=dot(bm,vec3(.299,.587,.114));
  float h0=texture2D(tRelevo,vUv).r, hx=texture2D(tRelevo,vUv+vec2(1./2048.,0.)).r, hy=texture2D(tRelevo,vUv+vec2(0.,1./1024.)).r;
  float relevo=clamp(1.+((h0-hx)*1.2+(hy-h0)*1.2)*9.*uTemRelevo*(1.-agua),.62,1.38);  // sombra leve nas montanhas (luz vinda do noroeste)
  vec3 terra=pow(bm,vec3(.74))*1.32*relevo;                                              // terra e gelo: cor natural, um pouco mais viva
  vec3 mar=mix(vec3(.012,.085,.23),vec3(.10,.42,.64),smoothstep(.02,.34,lb));     // mar: fundo azul-marinho, plataformas continentais mais claras
  vec3 dia=mix(terra,mar,agua); float lum=dot(dia,vec3(.299,.587,.114));
  if(uModo>1.5) dia=mix(vec3(lum)*vec3(.80,.87,.98),dia,.10); dia*=uBrilho; if(uModo>.5&&uModo<1.5) lz*=.16;
  vec3 nb=dia*vec3(.05,.07,.14)+noite*vec3(1.,.82,.55)*1.5;
  vec3 col=mix(nb,dia*(.52+.58*clamp(d,0.,1.)),lz);
  col+=vec3(1.,.45,.18)*exp(-pow(d*7.,2.))*.10*lz;                                // entardecer no limite dia/noite
  float sp=pow(max(dot(normalize(vNV),normalize(normalize(uSolV)+vec3(0.,0.,1.))),0.),160.); col+=vec3(1.,.93,.80)*sp*agua*.34*lz*step(uModo,1.5); // brilho do sol na água
  float rim=pow(1.-clamp(vNV.z,0.,1.),2.8); col+=vec3(.35,.6,1.)*rim*(.12+.5*lz);
  float ang=atan(vNL.z,vNL.x); float k=fract((ang-uT*1.6)/6.2831853); col+=vec3(.55,.8,1.)*pow(1.-k,10.)*.22*uVarre*step(0.,vNV.z);
  gl_FragColor=vec4(col,1.); }`;
const FS_NUVEM = `uniform vec3 uSol; uniform float uT,uOn; varying vec2 vUv; varying vec3 vNL; varying vec3 vNV;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=p*2.03+vec2(17.,9.); a*=.5; } return v; }
void main(){ vec2 uv=vec2(fract(vUv.x+uT*.0015),vUv.y); vec2 p=vec2(uv.x*14.,uv.y*7.);
  float c=fbm(p+vec2(fbm(p*.5+uT*.01)*1.6,0.)); c=smoothstep(.56,.82,c)*(1.-smoothstep(.82,.98,abs(vUv.y-.5)*2.));
  float d=dot(normalize(vNL),normalize(uSol)); float lz=smoothstep(-.12,.25,d);
  gl_FragColor=vec4(vec3(.92,.95,1.)*(.12+.88*lz), c*.42*uOn*(.25+.75*lz)); }`;
const FS_ATM = `uniform vec3 uSol; varying vec3 vNL; varying vec3 vNV; void main(){ float i=pow(.74+vNV.z*.9,3.2); float d=dot(normalize(vNL),normalize(uSol)); float k=.32+.68*smoothstep(-.35,.4,d);
  gl_FragColor=vec4(vec3(.33,.62,1.)*i*k*1.5,1.); }`;

function pontoEmPoligono(lat: number, lng: number, g: GeoGeometry): boolean {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  for (const poly of polys) { const a = poly[0]; if (!a || a.length < 3) continue; let dentro = false;
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const pi = a[i], pj = a[j]; if (!pi || !pj) continue; const [xi, yi] = pi, [xj, yj] = pj;
      if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro; }
    if (dentro) return true; }
  return false;
}
function segmentos(g: GeoGeometry, r: number): Float32Array {
  const out: number[] = []; const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  for (const poly of polys) for (const ring of poly) for (let i = 1; i < ring.length; i++) { const a = ring[i - 1]!, b = ring[i]!; if (Math.abs(a[0] - b[0]) > 180) continue;
    const p = ll(a[1], a[0], r), q = ll(b[1], b[0], r); out.push(p.x, p.y, p.z, q.x, q.y, q.z); }
  return new Float32Array(out);
}
// Plano B (sem arquivo de textura): pinta os países por latitude. Menos bonito, mas funciona sempre.
function texturaProcedural(paises: Pais[]): THREE.CanvasTexture {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d3558'); gr.addColorStop(.5, '#0b4a7a'); gr.addColorStop(1, '#0d3558'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (const f of paises) { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
    for (const poly of polys) { const firstRing = poly[0]; if (!firstRing?.length) continue; const latitudes = firstRing.map((point) => point[1]).filter((latitude): latitude is number => typeof latitude === 'number'); if (!latitudes.length) continue; const a = Math.abs(latitudes.reduce((sum, latitude) => sum + latitude, 0) / latitudes.length);
      x.fillStyle = a > 66 ? '#e8eef5' : a > 50 ? '#56704f' : a > 33 ? '#4f7d45' : a > 15 ? '#b39a62' : '#3f7a3b'; x.beginPath();
      for (const ring of poly) ring.forEach(([lo = 0, la = 0]: number[], i: number) => { const px = (lo + 180) / 360 * W, py = (90 - la) / 180 * H; if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.fill('evenodd'); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const GlobeTerraReal = forwardRef<GlobeHandle, Props>(function GlobeTerraReal(props, ref) {
  const host = useRef<HTMLDivElement>(null); const P = useRef(props); P.current = props;
  type Uniform<T> = { value: T };
type GlobeUniforms = {
  tDia: Uniform<THREE.Texture>; tNoite: Uniform<THREE.Texture>; tAgua: Uniform<THREE.Texture>; tRelevo: Uniform<THREE.Texture>;
  uSol: Uniform<THREE.Vector3>; uSolV: Uniform<THREE.Vector3>; uModo: Uniform<number>; uBrilho: Uniform<number>;
  uT: Uniform<number>; uVarre: Uniform<number>; uTemAgua: Uniform<number>; uTemRelevo: Uniform<number>;
};
type GlobeEffect = {
  m: THREE.Object3D; t0: number; dur: number; tipo: "anel" | "arco";
  mat: THREE.Material;
};
type GlobeRuntime = {
  nuvens?: THREE.Mesh; UN?: { uSol: Uniform<THREE.Vector3>; uT: Uniform<number>; uOn: Uniform<number> };
  setDist: (distance: number) => void; getDist: () => number; getBase: () => number;
  yaw: number; pitch: number; vy: number; vp: number; idle: number; alvo: { yaw: number; pitch: number } | null;
  marc?: THREE.Group; efeitos: GlobeEffect[]; globo?: THREE.Group; U?: GlobeUniforms; sel?: THREE.LineSegments;
  paises: Pais[]; arcosVistos: Set<string>; pulsosAnt: string[] | null; pickables: THREE.Mesh[];
  calor?: { c: HTMLCanvasElement; t: THREE.CanvasTexture }; uf?: THREE.LineSegments; ufSel?: THREE.LineSegments;
};
const S = useRef<GlobeRuntime>({} as GlobeRuntime); // estado interno da cena

  useImperativeHandle(ref, () => ({
    voarPara: (lat, lng, aproximar = true) => { const v = ll(lat, lng), rho = Math.hypot(v.x, v.z), s = S.current;
      s.alvo = { yaw: Math.atan2(-v.x, v.z), pitch: Math.atan2(v.y, rho) }; s.idle = -3; if (aproximar && s.setDist) s.setDist(s.getBase() * ZOOM_FOCUS); },
    zoom: (fator) => { const s = S.current; if (s.setDist) { s.setDist(s.getDist() * fator); s.idle = 0; } },
    visaoMundial: () => { const s = S.current; if (!s.setDist) return; s.alvo = { yaw: s.yaw, pitch: 0.35 }; s.setDist(s.getBase()); s.idle = IDLE_RESUME_SECONDS; },
  }), []);

  useEffect(() => {
    const el = host.current!; let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { P.current.onSemWebGL?.(); return; }
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches; const leve = P.current.qualidade === 'reduzido';
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, leve ? 1.25 : 2)); el.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100); let base = 3.9, dist = base; cam.position.set(0, 0, dist);
    const globo = new THREE.Group(); scene.add(globo); globo.rotation.order = 'XYZ';
    const paises = P.current.paises || []; const tex = new THREE.TextureLoader(); const preto = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); preto.needsUpdate = true;
    const U = { tDia: { value: preto as THREE.Texture }, tNoite: { value: preto as THREE.Texture }, tAgua: { value: preto as THREE.Texture }, uSol: { value: solUTC(P.current.hora || new Date()) }, uSolV: { value: new THREE.Vector3(0, 0, 1) }, uModo: { value: 0 }, uBrilho: { value: 1.0 }, uT: { value: 0 }, uVarre: { value: 0 }, uTemAgua: { value: 0 }, tRelevo: { value: preto as THREE.Texture }, uTemRelevo: { value: 0 } };
    tex.load('/texturas/earth-topology.png', t => { t.anisotropy = 4; U.tRelevo.value = t; U.uTemRelevo.value = 1; });   // relevo NASA (mesma origem das outras texturas); sem ele, globo liso
    const dia = (url?: string) => url ? tex.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; U.tDia.value = t; }, undefined, () => { U.tDia.value = texturaProcedural(paises); }) : (U.tDia.value = texturaProcedural(paises));
    dia(P.current.texturaDia); if (P.current.texturaNoite) tex.load(P.current.texturaNoite, t => { t.colorSpace = THREE.SRGBColorSpace; U.tNoite.value = t; });
    if (P.current.texturaAgua) tex.load(P.current.texturaAgua, t => { U.tAgua.value = t; U.uTemAgua.value = 1; });   // sem este arquivo o globo funciona do mesmo jeito, só sem o mar "em camadas"
    const seg = leve ? 64 : 128;
    const terra = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS_TERRA })); globo.add(terra);
    const atm = new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 64), new THREE.ShaderMaterial({ uniforms: { uSol: U.uSol }, vertexShader: VS, fragmentShader: FS_ATM, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); scene.add(atm);
    // F1: nuvens procedurais (ruído no shader, sem arquivo novo); só no modo completo — giram um pouco mais rápido que a Terra
    const UN = { uSol: U.uSol, uT: U.uT, uOn: { value: 0 } };
    const nuvens = new THREE.Mesh(new THREE.SphereGeometry(1.012, seg, seg), new THREE.ShaderMaterial({ uniforms: UN, vertexShader: VS, fragmentShader: FS_NUVEM, transparent: true, depthWrite: false })); nuvens.visible = !leve; globo.add(nuvens);
    // fronteiras (linhas finas de prata) e contorno do país selecionado
    const fr = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc9ced6, transparent: true, opacity: .26 }));
    const pos = paises.flatMap(f => Array.from(segmentos(f.geometry, 1.0015))); fr.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); globo.add(fr);
    const sel = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf2f5fa, transparent: true, opacity: .95, blending: THREE.AdditiveBlending })); globo.add(sel);
    // estrelas
    const ne = leve ? 500 : 1400, ea = new Float32Array(ne * 3); for (let i = 0; i < ne; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 10); ea.set([v.x, v.y, v.z], i * 3); }
    const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(ea, 3)), new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.2, sizeAttenuation: false, transparent: true, opacity: .65 })); scene.add(stars);
    const marc = new THREE.Group(); globo.add(marc); const efeitos: GlobeEffect[] = [];
    S.current = { nuvens, UN, setDist: (d: number) => { dist = clampZoom(d, base); }, getDist: () => dist, getBase: () => base, yaw: 0.4, pitch: 0.35, vy: 0, vp: 0, idle: 0, alvo: null, marc, efeitos, globo, U, sel, paises, arcosVistos: new Set<string>(), pulsosAnt: null as string[] | null, pickables: [] as THREE.Mesh[] };
    const s = S.current;

    const pick = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), new THREE.MeshBasicMaterial({ visible: false })); globo.add(pick);
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const mirar = (cx: number, cy: number) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); };
    const clique = (cx: number, cy: number) => {
      mirar(cx, cy); const hitT = ray.intersectObject(pick)[0]; const hp = ray.intersectObjects(s.pickables)[0];
      if (hp && (!hitT || hp.distance < hitT.distance + 0.05)) { P.current.onPonto?.(hp.object.userData.ponto); return; }
      if (!hitT) { P.current.onPais?.(null); return; }
      const [la, lo] = deLL(globo.worldToLocal(hitT.point.clone())); const f = paises.find(p => pontoEmPoligono(la, lo, p.geometry));
      P.current.onPais?.(f ? { id: String(f.id ?? ''), nome: f.properties.name, lat: la, lng: lo } : null);
      const E = P.current.estados; if (E && f && String(f.id) === E.paisId) P.current.onEstado?.(E.features.find(u => pontoEmPoligono(la, lo, u.geometry))?.uf ?? null);
    };
    // arrastar com inércia, zoom por roda e por pinça
    const dedos = new Map<number, { x: number; y: number }>(); let d0 = 0, mov = 0, ini = { x: 0, y: 0 }; const cv = renderer.domElement;
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); mov = 0; ini = { x: e.clientX, y: e.clientY }; s.idle = 0; s.alvo = null; cv.style.cursor = 'grabbing'; if (dedos.size === 2) { const [a, b] = [...dedos.values()] as [{ x: number; y: number }, { x: number; y: number }]; d0 = Math.hypot(a.x - b.x, a.y - b.y); } };
    cv.onpointermove = e => { const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; s.idle = 0;
      if (dedos.size === 2) { const [a, b] = [...dedos.values()] as [{ x: number; y: number }, { x: number; y: number }]; const d = Math.hypot(a.x - b.x, a.y - b.y); dist = clampZoom(dist * (d0 / d), base); d0 = d; return; }
      mov += Math.abs(dx) + Math.abs(dy); const k = 0.0045 * dist / 3.9; s.yaw += dx * k; s.pitch = Math.max(-1.25, Math.min(1.25, s.pitch + dy * k)); s.vy = dx * k; s.vp = dy * k; };
    cv.onpointerup = e => { dedos.delete(e.pointerId); cv.style.cursor = 'grab'; if (mov < 6 && dedos.size === 0) clique(e.clientX, e.clientY); };
    cv.onwheel = e => { e.preventDefault(); dist = clampZoom(dist * (1 + e.deltaY * 0.001), base); }; cv.addEventListener('wheel', cv.onwheel as EventListener, { passive: false });

    const ro = new ResizeObserver(() => { const w = el.clientWidth || 600, h = el.clientHeight || 600; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      const novo = 1 / Math.sin(0.82 * Math.atan(Math.tan(cam.fov * D2R / 2) * Math.min(1, cam.aspect))); dist = Math.min(Math.max(dist * novo / base, novo * 0.5), novo * 1.45); base = novo; }); ro.observe(el);   // o globo ocupa ~82% da menor dimensão da área
    let visivel = true, raf = 0, ult = performance.now(); const io = new IntersectionObserver(([e]) => { visivel = e!.isIntersecting; }); io.observe(el);
    const loop = (now: number) => { raf = requestAnimationFrame(loop); if (!visivel || document.hidden) { ult = now; return; }
      const dt = Math.min(0.05, (now - ult) / 1000); ult = now; const t = now / 1000;
      if (s.alvo) { const dy = Math.atan2(Math.sin(s.alvo.yaw - s.yaw), Math.cos(s.alvo.yaw - s.yaw)); s.yaw += dy * Math.min(1, dt * 4); s.pitch += (s.alvo.pitch - s.pitch) * Math.min(1, dt * 4); if (Math.abs(dy) < .002 && Math.abs(s.alvo.pitch - s.pitch) < .002) s.alvo = null; }
      else if (!dedos.size) { s.yaw += s.vy; s.pitch = Math.max(-1.25, Math.min(1.25, s.pitch + s.vp)); s.vy *= 0.94; s.vp *= 0.94; s.idle += dt; const vel = reduzido ? 0 : (P.current.velocidade ?? 0.05); if (vel > 0 && s.idle > IDLE_RESUME_SECONDS) s.yaw += dt * vel * Math.min(1, (s.idle - IDLE_RESUME_SECONDS) / 1.5); }   // retoma o giro suavemente
      globo.rotation.set(s.pitch, s.yaw, 0); globo.updateMatrixWorld(); U.uSolV.value.copy(U.uSol.value).applyQuaternion(globo.quaternion).normalize(); cam.position.z += (dist - cam.position.z) * Math.min(1, dt * 6);
      U.uT.value = t; UN.uOn.value += ((P.current.nuvens && P.current.modo !== 'prata' ? 1 : 0) - UN.uOn.value) * Math.min(1, dt * 2); U.uVarre.value += ((P.current.varrendo ? 1 : 0) - U.uVarre.value) * Math.min(1, dt * 5); stars.rotation.y = t * 0.002;
      for (let i = efeitos.length - 1; i >= 0; i--) { const f = efeitos[i]!, k = (t - f.t0) / f.dur;
        if (k >= 1) { (f.m.parent || scene).remove(f.m); if (f.m instanceof THREE.Mesh || f.m instanceof THREE.Line) f.m.geometry.dispose(); f.mat.dispose(); efeitos.splice(i, 1); continue; }
        if (f.tipo === 'anel') { const e = 1 + k * 4; f.m.scale.set(e, e, e); f.mat.opacity = 0.7 * (1 - k); } else if (f.mat instanceof THREE.ShaderMaterial) { const uP = f.mat.uniforms.uP; const uF = f.mat.uniforms.uF; if (uP && uF) { uP.value = Math.min(1.3, k * 1.6); uF.value = k > .7 ? 1 - (k - .7) / .3 : 1; } } }
      renderer.render(scene, cam); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.removeEventListener('wheel', cv.onwheel as EventListener); renderer.dispose(); scene.traverse((o: THREE.Object3D) => { if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points) { o.geometry.dispose(); const materials = Array.isArray(o.material) ? o.material : [o.material]; materials.forEach((material) => material.dispose()); } }); el.removeChild(renderer.domElement); };
  }, []); // eslint-disable-line

  // modo, hora do sol, contorno do país selecionado
  useEffect(() => { const uniforms = S.current.U; if (!uniforms) return; uniforms.uModo.value = { terra: 0, noite: 1, prata: 2 }[props.modo || 'terra'];
    const t = setInterval(() => { uniforms.uSol.value.copy(solUTC(P.current.hora || new Date())); }, 30000); uniforms.uSol.value.copy(solUTC(props.hora || new Date())); return () => clearInterval(t); }, [props.modo, props.hora]);
  useEffect(() => { const s = S.current; if (!s.sel) return; const f = (props.paises || []).find(p => String(p.id) === String(props.selecionado));
    s.sel.geometry.setAttribute('position', new THREE.Float32BufferAttribute(f ? Array.from(segmentos(f.geometry, 1.004)) : [], 3)); }, [props.selecionado, props.paises]);

  // A13: países pintados pelo semáforo (cor) e força da evidência (opacidade). Sem dado = sem cor. Redesenha só quando o dado muda.
  useEffect(() => { const s = S.current; if (!s.globo) return;
    if (!s.calor) { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1.0025, 96, 96), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); s.globo.add(m); s.calor = { c, t }; }
    const { c, t } = s.calor; const x = c.getContext('2d')!; x.clearRect(0, 0, c.width, c.height); const W = c.width, H = c.height;
    const E = props.estados?.luzes.length ? props.estados : null;
    for (const l of props.luzes || []) { if (E && l.paisId === E.paisId) continue; const f = (props.paises || []).find(p => String(p.id) === l.paisId); if (!f) continue;
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
      x.globalAlpha = 0.1 + 0.32 * Math.max(0, Math.min(1, l.intensidade)); x.fillStyle = l.hex; x.strokeStyle = l.hex; x.lineWidth = 2;
      for (const poly of polys) { x.beginPath(); for (const ring of poly) { let prev: number | null = null; ring.forEach(([lo = 0, la = 0]: number[], i: number) => { const px = (lo + 180) / 360 * W, py = (90 - la) / 180 * H; if (i === 0 || (prev != null && Math.abs(px - prev) > W / 2)) x.moveTo(px, py); else x.lineTo(px, py); prev = px; }); } x.fill('evenodd'); x.globalAlpha = Math.min(1, x.globalAlpha + 0.3); x.stroke(); x.globalAlpha = 0.1 + 0.32 * l.intensidade; } }
    if (E) for (const l of E.luzes) { const f = E.features.find(u => u.uf === l.uf); if (!f) continue; const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      x.globalAlpha = 0.08 + 0.5 * Math.max(0, Math.min(1, l.intensidade)); x.fillStyle = '#d6dde8';
      for (const poly of polys) { x.beginPath(); for (const ring of poly) ring.forEach(([lo = 0, la = 0]: number[], i: number) => { const px = (lo + 180) / 360 * W, py = (90 - la) / 180 * H; if (i > 0) { x.lineTo(px, py); } else { x.moveTo(px, py); } }); x.fill('evenodd'); } }
    x.globalAlpha = 1; for (const c of props.calor || []) { const px = (c.lng + 180) / 360 * W, py = (90 - c.lat) / 180 * H, r = 14 + 46 * c.forca, k = Math.max(0.3, Math.cos(c.lat * Math.PI / 180));
      for (const dx of [0, -W, W]) { const g = x.createRadialGradient(px + dx, py, 0, px + dx, py, r / k); g.addColorStop(0, `rgba(235,240,248,${0.18 + 0.5 * c.forca})`); g.addColorStop(1, 'rgba(235,240,248,0)'); x.fillStyle = g; x.save(); x.translate(px + dx, py); x.scale(1, k); x.translate(-(px + dx), -py); x.beginPath(); x.arc(px + dx, py, r / k, 0, 7); x.fill(); x.restore(); } }
    t.needsUpdate = true; }, [props.luzes, props.paises, props.estados, props.calor]);

  // A13b: divisas dos estados (só quando o app passa o mapa de um país) e contorno do estado escolhido
  useEffect(() => { const s = S.current; if (!s.globo) return;
    if (!s.uf) { s.uf = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc9ced6, transparent: true, opacity: .45 })); s.ufSel = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })); s.globo.add(s.uf); s.globo.add(s.ufSel); }
    const ufLines = s.uf; const selectedUfLine = s.ufSel; if (!ufLines || !selectedUfLine) return;
    const fs = props.estados?.features ?? []; ufLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(fs.flatMap(f => Array.from(segmentos(f.geometry, 1.003))), 3));
    const u = fs.find(f => f.uf === props.estados?.selecionado); selectedUfLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(u ? Array.from(segmentos(u.geometry, 1.005)) : [], 3)); }, [props.estados]);

  // alvos de clique invisíveis (o pauzinho foi removido na A13) com sinal real. Sem ponto, sem marcador.
  useEffect(() => { const s = S.current; if (!s.marc) return; const m: THREE.Group = s.marc;
    while (m.children.length) { const child = m.children.pop(); child?.traverse((o: THREE.Object3D) => { if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points) { o.geometry.dispose(); const materials = Array.isArray(o.material) ? o.material : [o.material]; materials.forEach((material) => material.dispose()); } }); } s.pickables = [];
    for (const p of props.pontos) { const n = ll(p.lat, p.lng, 1), g = new THREE.Group(); g.position.copy(n); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize());
      const r = 0.012 + Math.max(0, Math.min(1, p.valor)) * 0.026;
      g.userData.iso = p.iso2;
      if (p.hex) { // A14: barrinha por item, cor = avaliação do próprio item, altura = nota/volume
        const h = 0.02 + Math.max(0, Math.min(1, p.altura ?? 0.3)) * 0.09, fade = p.frescorMin > 1440 ? 0.55 : 1;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, h, 6).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: p.hex, transparent: true, opacity: 0.92 * fade }));
        const topo = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 8, 6).translate(0, h, 0), new THREE.MeshBasicMaterial({ color: p.hex, transparent: true, opacity: fade, blending: THREE.AdditiveBlending, depthWrite: false }));
        bar.userData.ponto = p; g.add(bar, topo); s.pickables.push(bar); m.add(g); continue; }
      const alvo = new THREE.Mesh(new THREE.SphereGeometry(Math.max(r * 2.2, 0.03), 8, 8), new THREE.MeshBasicMaterial({ visible: false })); alvo.userData.ponto = p; g.add(alvo); m.add(g); s.pickables.push(alvo); } }, [props.pontos]);
  // pulso quando chega sinal/venda real (o app passa os países em `pulsos`)
  useEffect(() => { const s = S.current; if (!s.marc || !props.pulsos?.length || s.pulsosAnt === props.pulsos) return; s.pulsosAnt = props.pulsos; const t0 = performance.now() / 1000;
    for (const iso of props.pulsos) { const g = s.marc.children.find((child) => child.userData.iso === iso); if (!g) continue; const mat = new THREE.MeshBasicMaterial({ color: 0xf2f5fa, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const anel = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.026, 40).rotateX(-Math.PI / 2), mat); g.add(anel); s.efeitos.push({ m: anel, t0, dur: 1.6, tipo: 'anel', mat }); } }, [props.pulsos]);
  // arcos: só a partir de eventos reais
  useEffect(() => { const s = S.current; if (!s.globo) return; const t0 = performance.now() / 1000;
    for (const a of props.arcos || []) { if (s.arcosVistos.has(a.id)) continue; s.arcosVistos.add(a.id); const A = ll(a.de[0], a.de[1]), B = ll(a.para[0], a.para[1]), ang = A.angleTo(B), pts: number[] = [], ts: number[] = [];
      for (let i = 0; i <= 64; i++) { const k = i / 64, p = A.clone().lerp(B, k).normalize().multiplyScalar(1 + 0.02 + 0.22 * Math.sin(Math.PI * k) * Math.min(1, ang / 1.5)); pts.push(p.x, p.y, p.z); ts.push(k); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('k', new THREE.Float32BufferAttribute(ts, 1));
      const mat = new THREE.ShaderMaterial({ uniforms: { uP: { value: 0 }, uF: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute float k; varying float vk; void main(){ vk=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float uP,uF; varying float vk; void main(){ float a=smoothstep(uP-.35,uP,vk)*step(vk,uP); gl_FragColor=vec4(vec3(.8,.9,1.)*a*uF, a*uF); }' });
      const linha = new THREE.Line(geo, mat); s.globo.add(linha); s.efeitos.push({ m: linha, t0, dur: 2.4, tipo: 'arco', mat }); } }, [props.arcos]);

  return <div ref={host} className={props.className} style={{ width: '100%', height: '100%', minHeight: 320 }} role="img" aria-label="Globo 3D com os países que têm sinais de mercado reais" />;
});
export default GlobeTerraReal;
