/** Original articulated Ninja Phantom built from procedural geometry (browser-only). */
import * as THREE from 'three';
import { phantomPose } from './ninja-phantom-pose';

export function buildNinjaPhantom(mats: { armor: THREE.Material; trim: THREE.Material; energy: THREE.Material }, accent: THREE.Color) {
  const root = new THREE.Group();
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; return o; };
  const joint = (parent: THREE.Object3D, x: number, y: number) => { const j = new THREE.Group(); j.position.set(x, y, 0); parent.add(j); return j; };
  const pelvis = joint(root, 0, 1.0);
  pelvis.add(mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), mats.armor));
  const spine = joint(pelvis, 0, 0.1);
  spine.add(mesh(new THREE.CapsuleGeometry(0.2, 0.36, 4, 10), mats.armor, 0.3));
  spine.add(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.28), mats.trim, 0.52));
  const core = mesh(new THREE.OctahedronGeometry(0.07), mats.energy, 0.36); core.position.z = 0.2; spine.add(core);
  const neck = joint(spine, 0, 0.62);
  const helmet = mesh(new THREE.SphereGeometry(0.17, 16, 12), mats.armor, 0.14); helmet.scale.set(1, 1.15, 1.05); neck.add(helmet);
  const crest = mesh(new THREE.ConeGeometry(0.05, 0.22, 4), mats.trim, 0.34); crest.rotation.x = -0.4; neck.add(crest);
  const eyes = mesh(new THREE.BoxGeometry(0.24, 0.035, 0.04), mats.energy, 0.15); eyes.position.z = 0.16; neck.add(eyes);
  const limb = (parent: THREE.Object3D, x: number, y: number, len: number, r: number) => {
    const upper = joint(parent, x, y); upper.add(mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mats.armor, -len / 2 - r));
    const lower = joint(upper, 0, -len - r * 2); lower.add(mesh(new THREE.CapsuleGeometry(r * 0.85, len, 3, 8), mats.armor, -len / 2 - r));
    lower.add(mesh(new THREE.BoxGeometry(r * 2.2, 0.03, r * 2.2), mats.energy, -len * 0.3));
    const end = mesh(new THREE.BoxGeometry(r * 2, r * 1.4, r * 2.6), mats.trim, -len - r * 2.2); lower.add(end);
    return { upper, lower };
  };
  const legs = [limb(pelvis, -0.12, -0.08, 0.32, 0.075), limb(pelvis, 0.12, -0.08, 0.32, 0.075)];
  const arms = [limb(spine, -0.3, 0.5, 0.24, 0.06), limb(spine, 0.3, 0.5, 0.24, 0.06)];
  const blade = mesh(new THREE.BoxGeometry(0.02, 0.6, 0.05), mats.trim, -0.62); arms[1]!.lower.add(blade);
  const glow = new THREE.PointLight(accent, 4, 3); glow.position.set(0, 1.5, 0.4); root.add(glow);
  // Particle cloud used for vanish/reappear.
  const n = 160, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed[i * 3] = Math.sin(i * 12.9) * 0.3; seed[i * 3 + 1] = (i / n) * 1.8; seed[i * 3 + 2] = Math.cos(i * 78.2) * 0.2; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ color: accent, size: 0.04, transparent: true, opacity: 0, depthWrite: false });
  const particles = new THREE.Points(pGeo, pMat); root.add(particles);
  const body = [pelvis];
  const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
  const update = (t: number) => {
    const p = phantomPose(t);
    pelvis.position.y = 1.0 + p.y; root.position.x = p.x; pelvis.rotation.y = p.turn + Math.PI * 0.15; spine.rotation.x = p.spine; neck.rotation.y = p.head;
    legs.forEach((l, i) => { l.upper.rotation.x = -p.hip[i]!; l.lower.rotation.x = p.knee[i]!; });
    arms.forEach((a, i) => { a.upper.rotation.x = p.shoulder[i]!; a.lower.rotation.x = -p.elbow[i]!; });
    const v = p.visibility; body.forEach(b => (b.visible = v > 0.05)); pelvis.scale.setScalar(0.6 + 0.4 * v);
    const scatter = 1 - v; pMat.opacity = scatter > 0.02 ? Math.min(1, scatter * 1.4) * (v > 0 ? 1 : 0.4) : 0;
    for (let i = 0; i < n; i++) { const k = scatter * (1 + (i % 7) * 0.3); pos[i * 3] = seed[i * 3]! * (1 + k * 4) + Math.sin(t * 3 + i) * k * 0.3; pos[i * 3 + 1] = seed[i * 3 + 1]! + p.y + k * 0.8; pos[i * 3 + 2] = seed[i * 3 + 2]! * (1 + k * 4); }
    posAttr.needsUpdate = true; glow.intensity = 2 + 3 * v;
    return p;
  };
  return { root, update };
}
