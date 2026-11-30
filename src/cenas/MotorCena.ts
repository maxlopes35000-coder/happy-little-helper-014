/** D5 · motor 3D (carregado só por import()). Um renderer por tela, pausa fora da tela/aba oculta, dispose completo. */
import * as THREE from "three";
import { abertura, distanciaCamera, amortecer, proximoNivel } from "./progresso";

export type NivelCena = "alta" | "media";
export type Motor = { setProgresso(p: number): void; setPonteiro(x: number, y: number): void; dispose(): void; info(): { geometrias: number; texturas: number } };

function texturaEscovada(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 256; c.height = 16; const g = c.getContext("2d");
  if (!g) return new THREE.CanvasTexture(c);
  for (let x = 0; x < 256; x++) { const v = 150 + Math.floor(Math.random() * 90); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 16); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1); return t;
}

function shuriken(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape(); const R = 1.25, r = 0.28;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr = i % 2 ? r : R; if (i === 0) { s.moveTo(rr, 0); } else { s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
}

export function criarMotor(canvas: HTMLCanvasElement, opts: { acento: string; nivel: NivelCena; aoPerderContexto: () => void; aoRebaixar: (n: "media" | "baixa") => void }): Motor {
  let nivel = opts.nivel;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: nivel === "alta", alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, nivel === "alta" ? 1.5 : 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const cena = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100); cam.position.set(0, 0.6, 9);
  const acc = new THREE.Color(opts.acento);
  const tokens = getComputedStyle(canvas);
  const color = (name: string) => new THREE.Color(tokens.getPropertyValue(name).trim() || opts.acento);
  const silver = color("--scene-silver"), cyan = color("--scene-cyan"), pink = color("--scene-pink"), gold = color("--scene-gold");
  const surface = color("--scene-surface"), gridColor = color("--scene-grid");
  // ambiente gerado por código (sem arquivo HDR)
  const pmrem = new THREE.PMREMGenerator(renderer); const amb = new THREE.Scene();
  amb.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ color: surface, side: THREE.BackSide })));
  const faixa = new THREE.Mesh(new THREE.PlaneGeometry(12, 2), new THREE.MeshBasicMaterial({ color: silver })); faixa.position.set(0, 6, -2); faixa.lookAt(0, 0, 0); amb.add(faixa);
  const envRT = pmrem.fromScene(amb, 0.04); cena.environment = envRT.texture;
  cena.add(new THREE.AmbientLight(silver, 0.55));
  const lanterna = new THREE.PointLight(cyan, 22, 20); lanterna.position.set(2, 2, 4); cena.add(lanterna);
  const luzRosa = new THREE.PointLight(pink, 28, 18); luzRosa.position.set(-3, 1, 3); cena.add(luzRosa);
  const luzOuro = new THREE.PointLight(gold, 18, 16); luzOuro.position.set(1, -2, 3); cena.add(luzOuro);
  const raiz = new THREE.Group(); cena.add(raiz);
  // núcleo neon
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 16), new THREE.MeshStandardMaterial({ color: surface, emissive: silver, emissiveIntensity: 2.2 }));
  const arame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshBasicMaterial({ color: acc, wireframe: true, transparent: true, opacity: 0.55 }));
  raiz.add(nucleo, arame);
  // casca de vidro: placas hexagonais instanciadas (2 metades × 20)
  const vidro = nivel === "alta"
    ? new THREE.MeshPhysicalMaterial({ color: silver, metalness: 0, roughness: 0.08, transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.55, envMapIntensity: 1.2 })
    : new THREE.MeshStandardMaterial({ color: silver, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.28, emissive: cyan, emissiveIntensity: 0.12 });
  const hexGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.04, 6);
  const metades = [new THREE.InstancedMesh(hexGeo, vidro, 20), new THREE.InstancedMesh(hexGeo, vidro, 20)];
  const base: THREE.Matrix4[][] = [[], []]; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 40; i++) {
    const k = i % 2, j = Math.floor(i / 2); const y = 1 - (j + 0.5) / 10 * 2, r = Math.sqrt(1 - y * y), th = j * 2.39996 + (k ? Math.PI : 0);
    const n = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); if ((n.x > 0 ? 1 : 0) !== k) n.x *= -1;
    q.setFromUnitVectors(up, n); m4.compose(n.clone().multiplyScalar(1.5), q, new THREE.Vector3(1, 1, 1)); base[k]?.push(m4.clone()); metades[k]?.setMatrixAt(j, m4);
  }
  raiz.add(...metades);
  // anéis de metal escovado
  const escovado = texturaEscovada();
  const metal = new THREE.MeshStandardMaterial({ color: silver, metalness: 1, roughness: 0.35, roughnessMap: escovado });
  const aneis = [cyan, pink, gold].map((cor, i) => { const material = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 1.4, metalness: 0.65, roughness: 0.25 }); const a = new THREE.Mesh(new THREE.TorusGeometry(2.1 + i * 0.28, 0.045, 8, nivel === "alta" ? 96 : 48), material); a.rotation.set(i * 1.1, i * 0.7, 0); raiz.add(a); return a; });
  // 4 lâminas shuriken em leque
  const geoS = shuriken(); const laminas = [0, 1, 2, 3].map((i) => { const l = new THREE.Mesh(geoS, metal); l.scale.setScalar(0.55); l.rotation.z = (i * Math.PI) / 2; raiz.add(l); return l; });
  // chão de grade + poeira
  const grade = new THREE.GridHelper(30, 30, cyan, gridColor); (grade.material as THREE.Material).transparent = true; (grade.material as THREE.Material).opacity = 0.25; grade.position.y = -3; cena.add(grade);
  const nPo = nivel === "alta" ? 600 : 200; const pos = new Float32Array(nPo * 3); for (let i = 0; i < nPo; i++) { pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = Math.random() * 8 - 3; pos[i * 3 + 2] = (Math.random() - 0.5) * 8; }
  const geoPo = new THREE.BufferGeometry(); geoPo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const poeira = new THREE.Points(geoPo, new THREE.PointsMaterial({ color: acc, size: 0.035, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); cena.add(poeira);

  let alvoP = 0, p = 0, px = 0, py = 0, sx = 0, sy = 0, raf = 0, visivel = true, ult = performance.now(), t = 0;
  const quadros: number[] = [];
  const tam = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(tam); ro.observe(canvas); tam();
  const io = new IntersectionObserver(([e]) => { visivel = !!e?.isIntersecting; if (visivel) laco(); }); io.observe(canvas);
  const vis = () => { if (!document.hidden) laco(); }; document.addEventListener("visibilitychange", vis);
  const perdeu = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); opts.aoPerderContexto(); };
  canvas.addEventListener("webglcontextlost", perdeu);

  function quadro(agora: number) {
    raf = 0; if (!visivel || document.hidden) return;
    const dt = Math.min(50, agora - ult); ult = agora; t += dt / 1000;
    quadros.push(dt); if (quadros.length > 120) { const media = 1000 / (quadros.reduce((a, b) => a + b, 0) / quadros.length); quadros.length = 0; const nn = proximoNivel(nivel, media); if (nn !== nivel) { if (nn === "baixa") { opts.aoRebaixar("baixa"); return; } nivel = nn; renderer.setPixelRatio(1); opts.aoRebaixar("media"); } }
    p = amortecer(p, alvoP, dt); sx = amortecer(sx, px, dt, 0.05); sy = amortecer(sy, py, dt, 0.05);
    const ab = abertura(p);
    raiz.rotation.y = t * 0.15 + sx * 0.25; raiz.rotation.x = sy * 0.15;
    arame.rotation.y = -t * 0.4; nucleo.scale.setScalar(1 + Math.sin(t * 2) * 0.03);
    for (let k = 0; k < 2; k++) { const metade = metades[k]; if (!metade) continue; const lado = k ? 1 : -1; for (let j = 0; j < 20; j++) { const matriz = base[k]?.[j]; if (!matriz) continue; m4.copy(matriz); v.set(lado * ab * 2.2, 0, 0); m4.setPosition(new THREE.Vector3().setFromMatrixPosition(m4).add(v)); metade.setMatrixAt(j, m4); } metade.instanceMatrix.needsUpdate = true; }
    aneis.forEach((a, i) => { a.rotation.z += dt * 0.0003 * (i + 1); a.position.set(0, (i - 1) * ab * 1.4, 0); });
    laminas.forEach((l, i) => { const ang = (i * Math.PI) / 2 + ab * 0.6; l.position.set(Math.cos(ang) * (0.2 + ab * 3), Math.sin(ang) * (0.2 + ab * 3), -0.4); l.rotation.z = ang + t * 0.8 * ab; });
    poeira.position.y = (t * 0.08) % 1;
    cam.position.z = distanciaCamera(p); cam.position.x = sx * 0.4; cam.lookAt(0, 0, 0);
    lanterna.position.set(sx * 4, -sy * 3 + 1, 4);
    renderer.render(cena, cam); canvas.dataset.progresso = p.toFixed(3); canvas.dataset.tempo = t.toFixed(2); laco();
  }
  function laco() { if (!raf) { ult = performance.now(); raf = requestAnimationFrame(quadro); } }
  laco();

  return {
    setProgresso(n) { alvoP = n; },
    setPonteiro(x, y) { px = x; py = y; },
    info: () => ({ geometrias: renderer.info.memory.geometries, texturas: renderer.info.memory.textures }),
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); canvas.removeEventListener("webglcontextlost", perdeu);
      cena.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose()); });
      metades.forEach((m) => m.dispose()); escovado.dispose(); envRT.dispose(); pmrem.dispose(); amb.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
