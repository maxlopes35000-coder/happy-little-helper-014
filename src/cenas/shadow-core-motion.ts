export type CoreActivity = "idle" | "listening" | "thinking" | "speaking";
export function advanceCoreAngle(angle: number, delta: number, activity: CoreActivity) {
  const dt = Number.isFinite(delta) ? Math.min(0.08, Math.max(0, delta)) : 0;
  const speed = activity === "thinking" ? 1.7 : activity === "speaking" ? 1.25 : 1;
  return angle + dt * 0.16 * speed;
}
export function coreScroll(top: number, height: number, viewport: number) {
  const range = height - viewport;
  return range > 0 ? Math.min(1, Math.max(0, top / range)) : 0;
}
export function coreMotion(time: number, progress: number, activity: CoreActivity) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const speed = activity === "thinking" ? 1.7 : activity === "speaking" ? 1.25 : 1;
  return {
    cameraZ: 10.8 - p * 2.8,
    separation: p * 0.85 + (Math.sin(time * 0.45) + 1) * 0.07,
    ringAngle: time * 0.16 * speed,
    energy: 0.65 + p * 0.35 + (activity === "listening" ? (Math.sin(time * 2.4) + 1) * 0.22 : activity === "speaking" ? (Math.sin(time * 4) + 1) * 0.3 : 0),
    phantom: time % 36 > 24 && time % 36 < 30 ? Math.sin((time % 36 - 24) / 6 * Math.PI) : 0,
  };
}