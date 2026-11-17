/** Pure choreography for the articulated Ninja Phantom (no three.js). Angles in radians. */
export type PhantomMove = 'walk' | 'run' | 'jump' | 'spin' | 'vanish' | 'reappear' | 'strike';
export const PHANTOM_SEQUENCE: { move: PhantomMove; seconds: number }[] = [
  { move: 'walk', seconds: 4 }, { move: 'run', seconds: 2.5 }, { move: 'jump', seconds: 1.4 },
  { move: 'spin', seconds: 1.6 }, { move: 'strike', seconds: 1.8 }, { move: 'vanish', seconds: 1.2 }, { move: 'reappear', seconds: 1.2 },
];
export const PHANTOM_CYCLE = PHANTOM_SEQUENCE.reduce((s, m) => s + m.seconds, 0);
export interface PhantomPose {
  move: PhantomMove; phase: number; x: number; y: number; turn: number; visibility: number;
  hip: [number, number]; knee: [number, number]; shoulder: [number, number]; elbow: [number, number]; head: number; spine: number;
}
export function phantomMoveAt(t: number): { move: PhantomMove; phase: number } {
  let r = ((t % PHANTOM_CYCLE) + PHANTOM_CYCLE) % PHANTOM_CYCLE;
  for (const s of PHANTOM_SEQUENCE) { if (r < s.seconds) return { move: s.move, phase: r / s.seconds }; r -= s.seconds; }
  return { move: 'walk', phase: 0 };
}
export function phantomPose(t: number): PhantomPose {
  const { move, phase } = phantomMoveAt(t);
  const gait = (speed: number, amp: number) => { const s = Math.sin(t * speed); return { hip: [s * amp, -s * amp] as [number, number], knee: [Math.max(0, -s) * amp * 1.4, Math.max(0, s) * amp * 1.4] as [number, number], shoulder: [-s * amp * 0.8, s * amp * 0.8] as [number, number] }; };
  const base: PhantomPose = { move, phase, x: 0, y: 0, turn: 0, visibility: 1, hip: [0, 0], knee: [0, 0], shoulder: [0, 0], elbow: [0.3, 0.3], head: 0, spine: 0 };
  switch (move) {
    case 'walk': { const g = gait(5, 0.45); return { ...base, ...g, x: -1 + phase * 1.2, y: Math.abs(Math.sin(t * 5)) * 0.04 }; }
    case 'run': { const g = gait(10, 0.8); return { ...base, ...g, elbow: [1.2, 1.2], spine: 0.25, x: 0.2 + phase * 1.3, y: Math.abs(Math.sin(t * 10)) * 0.1 }; }
    case 'jump': { const h = Math.sin(phase * Math.PI); return { ...base, x: 1.5, y: h * 1.2, hip: [-0.9 * h, -0.6 * h], knee: [1.4 * h, 1.2 * h], shoulder: [-2.4 * h, -2.4 * h] }; }
    case 'spin': return { ...base, x: 1.5, turn: phase * Math.PI * 2, shoulder: [-1.4, -1.4], elbow: [0, 0] };
    case 'strike': { const k = Math.sin(phase * Math.PI); return { ...base, x: 1.5 - k * 0.3, shoulder: [-1.6 * k, 0.6 * k], elbow: [0.1, 1.4 * k], hip: [0.5 * k, -0.4 * k], knee: [0.2, 0.8 * k], spine: -0.2 * k, head: 0.3 * k }; }
    case 'vanish': return { ...base, x: 1.5, visibility: 1 - phase };
    case 'reappear': return { ...base, x: -1, visibility: phase };
  }
}
