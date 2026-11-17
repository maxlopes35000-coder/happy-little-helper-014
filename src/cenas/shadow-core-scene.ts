/** Browser-only, dynamically loaded by the existing ambient mount. */
import * as THREE from 'three';
import { advanceCoreAngle, coreMotion, coreScroll, type CoreActivity } from './shadow-core-motion';

export function mountShadowCore(host: HTMLDivElement, compact: boolean, onFail: () => void, storyProgress?: () => number) {
  const token = (name: string) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${name})`; host.appendChild(probe);
    const color = new THREE.Color(getComputedStyle(probe).color); probe.remove(); return color;
  };
  const silver = token('--radar-silver'), bright = token('--radar-silver-bright');
  const surface = token('--nx-surface'), accent = token('--section-color');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !compact, powerPreference: 'low-power' });
  renderer.setPixelRatio(compact ? 1 : Math.min(devicePixelRatio, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(surface, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(surface, 0.022);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 70);
  const root = new THREE.Group(); scene.add(root);
  const texCanvas = document.createElement('canvas'); texCanvas.width = 256; texCanvas.height = 32;
  const ctx = texCanvas.getContext('2d');
  if (ctx) for (let x = 0; x < 256; x++) { const v = 100 + (x * 73 % 130); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, 0, 1, 32); }
  const texture = new THREE.CanvasTexture(texCanvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  const metal = new THREE.MeshStandardMaterial({ color: silver, metalness: 0.95, roughness: 0.32, roughnessMap: texture });
  const dark = new THREE.MeshStandardMaterial({ color: surface, metalness: 0.8, roughness: 0.4 });
  const energy = new THREE.MeshStandardMaterial({ color: bright, emissive: accent, emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.24 });
  const env = new THREE.Scene();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(15, 16, 8), new THREE.MeshBasicMaterial({ color: surface, side: THREE.BackSide })); env.add(sphere);
  for (let i = 0; i < 3; i++) { const panel = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({ color: i === 2 ? accent : bright })); panel.position.set((i - 1) * 6, 5 - i * 4, 5); panel.lookAt(0, 0, 0); env.add(panel); }
  const pmrem = new THREE.PMREMGenerator(renderer); const envRT = pmrem.fromScene(env, 0.08); scene.environment = envRT.texture;
  scene.add(new THREE.AmbientLight(bright, 0.8));
  const key = new THREE.DirectionalLight(bright, 3.5); key.position.set(-4, 6, 6); scene.add(key);
  const fill = new THREE.PointLight(accent, 35, 20); fill.position.set(3, 1, 4); scene.add(fill);
  const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), dark); root.add(nucleus);
  const heart = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.035, 8, 48), energy); root.add(heart);
  const rings = Array.from({ length: 3 }, (_, i) => {
    const ring = new THREE.Group();
    const radius = 1.35 + i * 0.42;
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.09, 8, compact ? 48 : 80), metal));
    const rail = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.12, 0.018, 6, 64, Math.PI * 1.5), energy); ring.add(rail);
    const count = compact ? 12 : 20;
    const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.17, 0.22), metal, count);
    const dummy = new THREE.Object3D();
    for (let j = 0; j < count; j++) { const a = j / count * Math.PI * 2; dummy.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0); dummy.rotation.z = a; dummy.updateMatrix(); teeth.setMatrixAt(j, dummy.matrix); }
    ring.add(teeth); root.add(ring); return ring;
  });
  const fragments = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12), metal, compact ? 14 : 30); root.add(fragments);
  const dummy = new THREE.Object3D();
  const dustGeo = new THREE.BufferGeometry(); const positions = new Float32Array((compact ? 120 : 360) * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = Math.sin(i * 127.1) * (i % 3 === 2 ? 6 : 8);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: silver, size: 0.024, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(dust);
  const waveMaterial = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.1, depthWrite: false });
  const wave = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.013, 6, 64), waveMaterial); root.add(wave);
  // Original abstract Phantom visor: a generated metallic apparition, not a borrowed character/model.
  const phantom = new THREE.Group();
  const maskShape = new THREE.Shape(); maskShape.moveTo(-0.6, 0.3); maskShape.lineTo(-0.45, -0.35); maskShape.lineTo(0, -0.65); maskShape.lineTo(0.45, -0.35); maskShape.lineTo(0.6, 0.3); maskShape.lineTo(0, 0.7); maskShape.closePath();
  const maskMaterial = new THREE.MeshStandardMaterial({ color: silver, metalness: 0.9, roughness: 0.3, transparent: true });
  phantom.add(new THREE.Mesh(new THREE.ExtrudeGeometry(maskShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 2, steps: 1 }), maskMaterial));
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.055, 0.05), energy); visor.position.set(0, 0.12, 0.27); phantom.add(visor); root.add(phantom);
  let disposed = false, raf = 0, last = 0, time = 0, ringAngle = 0, progress = 0, targetScroll = 0, px = 0, py = 0;
  let activity: CoreActivity = 'idle', competing = false, fps = compact ? 18 : 25, slow = 0;
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  const scroll = (event?: Event) => { const el = event?.target instanceof HTMLElement && event.target.scrollHeight > event.target.clientHeight ? event.target : document.scrollingElement; targetScroll = coreScroll(el?.scrollTop ?? 0, el?.scrollHeight ?? innerHeight, el instanceof HTMLElement ? el.clientHeight : innerHeight); };
  const pointer = (e: PointerEvent) => { if (e.pointerType === 'mouse') { px = (e.clientX / innerWidth - 0.5) * 0.5; py = (e.clientY / innerHeight - 0.5) * 0.3; } };
  const readState = () => {
    const mascot = document.querySelector('.pm[data-s]')?.getAttribute('data-s');
    const listening = document.querySelector('[aria-label="Parar e enviar áudio"],[aria-label="Ouvindo: toque de novo para enviar"]');
    const activeChat = document.querySelector('[data-core-chat-state]')?.getAttribute('data-core-chat-state');
    activity = listening || mascot === 'ouvir' || activeChat === 'listening' ? 'listening' : mascot === 'pensar' || activeChat === 'thinking' ? 'thinking' : mascot === 'falar' || activeChat === 'speaking' ? 'speaking' : 'idle';
    // Give operational canvases priority: no concurrent decorative GPU rendering.
    competing = !storyProgress && Array.from(document.querySelectorAll('canvas')).some(c => { if (host.contains(c)) return false; const r = c.getBoundingClientRect(); return c.closest('[data-modo="3d"],.d7-globe-frame,.ninja-editor-workspace') !== null && r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; });
    host.dataset.activity = activity;
  };
  const chat = (e: Event) => { const detail = (e as CustomEvent).detail; if (detail?.type === 'chat') activity = detail.phase === 'submitted' ? 'thinking' : detail.phase === 'streaming' ? 'speaking' : detail.phase === 'typing' ? 'listening' : 'idle'; };
  const interval = setInterval(readState, 300);
  const frame = (now: number) => {
    raf = 0; if (disposed || document.hidden) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / fps) return;
    const raw = last ? now - last : 40; last = now;
    const bounds = host.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) { host.dataset.paused = 'true'; return; }
    if (competing) { host.dataset.paused = 'true'; return; }
    delete host.dataset.paused;
    if (raw > 110) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 60) { fps = 12; renderer.setPixelRatio(0.8); host.dataset.budget = 'low'; }
    const dt = Math.min(raw / 1000, 0.08); time += dt;
    ringAngle = advanceCoreAngle(ringAngle, dt, activity);
    progress += ((storyProgress?.() ?? targetScroll) - progress) * (1 - Math.exp(-3 * dt));
    const m = coreMotion(time, progress, activity);
    root.position.set(storyProgress ? 0 : compact ? 0.7 : 2.8, 0.7 + Math.sin(time * 0.45) * 0.16, 0);
    root.rotation.set(-0.12 + py * 0.3, time * 0.045 + px, 0.12);
    rings.forEach((ring, i) => { ring.rotation.set(0.5 + i * 0.65 + progress * 0.6, i * 0.5, ringAngle * (i % 2 ? -1 : 1) * (i + 1)); ring.position.y = (i - 1) * m.separation; });
    nucleus.rotation.y = -time * 0.2; heart.rotation.x = time * 0.2; energy.emissiveIntensity = m.energy * 1.6;
    for (let i = 0; i < fragments.count; i++) { const a = i * 2.39996 + time * 0.08; const r = 2.6 + m.separation + Math.sin(time * 0.6 + i) * 0.16; dummy.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.7, Math.sin(i * 4.8) * 1.4); dummy.rotation.set(time * 0.2 + i, i, a); dummy.updateMatrix(); fragments.setMatrixAt(i, dummy.matrix); } fragments.instanceMatrix.needsUpdate = true;
    dust.rotation.y = time * 0.012; dust.position.y = Math.sin(time * 0.2) * 0.3;
    wave.scale.setScalar(1 + time % 6 / 6 * 0.5); waveMaterial.opacity = (1 - time % 6 / 6) * 0.12;
    phantom.visible = m.phantom > 0; maskMaterial.opacity = m.phantom; phantom.position.set(-3.5 + m.phantom * 0.4, -1, 0.3); phantom.rotation.y = -0.3 + m.phantom * 0.6;
    fill.intensity = 25 + m.energy * 12;
    camera.position.set(px * 0.3 + Math.sin(time * 0.12) * 0.18, 0.7 + py * 0.25, m.cameraZ + (compact ? 1.3 : 0)); camera.lookAt(compact ? 0 : 1.2, 0.2, 0);
    renderer.render(scene, camera);
    host.dataset.sceneReady = 'true'; host.dataset.time = time.toFixed(2); host.dataset.scroll = progress.toFixed(3); host.dataset.drawCalls = String(renderer.info.render.calls); host.dataset.triangles = String(renderer.info.render.triangles);
    host.dataset.ringAngle = ringAngle.toFixed(4);
  };
  const visibility = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden && !disposed) raf = requestAnimationFrame(frame); };
  const loss = (e: Event) => { e.preventDefault(); onFail(); };
  renderer.domElement.addEventListener('webglcontextlost', loss);
  window.addEventListener('scroll', scroll, { passive: true, capture: true }); window.addEventListener('pointermove', pointer, { passive: true }); window.addEventListener('promax:event', chat);
  document.addEventListener('visibilitychange', visibility); scroll(); readState(); raf = requestAnimationFrame(frame);
  return () => {
    disposed = true; cancelAnimationFrame(raf); clearInterval(interval); ro.disconnect();
    window.removeEventListener('scroll', scroll, true); window.removeEventListener('pointermove', pointer); window.removeEventListener('promax:event', chat); document.removeEventListener('visibilitychange', visibility);
    renderer.domElement.removeEventListener('webglcontextlost', loss);
    for (const tree of [scene, env]) tree.traverse(o => { const mesh = o as THREE.Mesh; mesh.geometry?.dispose(); const mats = mesh.material ? Array.isArray(mesh.material) ? mesh.material : [mesh.material] : []; mats.forEach(m => m.dispose()); if (o instanceof THREE.InstancedMesh) o.dispose(); });
    texture.dispose(); envRT.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    delete host.dataset.sceneReady; delete host.dataset.paused;
  };
}
