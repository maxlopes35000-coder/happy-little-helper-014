/**
 * PROMAX idle poses (pure). Poses only play while the mascot is idle; they are decoration and
 * never carry information, numbers or claims.
 */
export const PROMAX_POSES = [
  "olhar", "acenar", "cocar", "alongar", "shuriken", "clone", "meditar", "cha", "ler",
  "pular", "mortal", "dancar", "postura", "equilibrio", "afiar", "dormir", "celebrar",
] as const;

export type PromaxPose = (typeof PROMAX_POSES)[number];
export type PoseEyes = "open" | "happy" | "closed";

export const POSE_EYES: Record<PromaxPose, PoseEyes> = {
  olhar: "open", acenar: "happy", cocar: "open", alongar: "closed", shuriken: "open",
  clone: "open", meditar: "closed", cha: "happy", ler: "open", pular: "happy", mortal: "happy",
  dancar: "happy", postura: "open", equilibrio: "open", afiar: "open", dormir: "closed", celebrar: "happy",
};

/** How long each pose stays on screen before returning to the guard stance. */
export const POSE_MS: Record<PromaxPose, number> = {
  olhar: 2400, acenar: 2000, cocar: 2200, alongar: 2200, shuriken: 1600, clone: 2000,
  meditar: 3600, cha: 3000, ler: 3400, pular: 1400, mortal: 1200, dancar: 3000,
  postura: 2600, equilibrio: 2800, afiar: 2600, dormir: 3600, celebrar: 2200,
};

export function isPromaxPose(value: unknown): value is PromaxPose {
  return typeof value === "string" && (PROMAX_POSES as readonly string[]).includes(value);
}

/** Picks the next pose from a random number in [0,1); never repeats the previous pose. */
export function pickPose(random: number, previous?: string): PromaxPose {
  const pool = PROMAX_POSES.filter((p) => p !== previous);
  const r = Math.min(Math.max(Number.isFinite(random) ? random : 0, 0), 0.999999);
  return pool[Math.floor(r * pool.length)] ?? PROMAX_POSES[0];
}
