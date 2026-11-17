/**
 * Global Intelligence F1 — pure rules for the globe's natural motion and "Ver no globo" links.
 * Rotation never depends on page scroll; the renderer only reads these numbers.
 */
export type GlobeSpeed = "parado" | "lenta" | "normal" | "rapida";

export const GLOBE_SPEEDS: { id: GlobeSpeed; label: string; radPerSec: number }[] = [
  { id: "parado", label: "Parado", radPerSec: 0 },
  { id: "lenta", label: "Lenta", radPerSec: 0.025 },
  { id: "normal", label: "Normal", radPerSec: 0.05 },
  { id: "rapida", label: "Rápida", radPerSec: 0.12 },
];

/** Seconds without touching the globe before the natural rotation resumes. */
export const IDLE_RESUME_SECONDS = 2.5;

export function speedRadPerSec(speed: GlobeSpeed, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return GLOBE_SPEEDS.find((s) => s.id === speed)?.radPerSec ?? 0.05;
}

export function parseSpeed(v: unknown): GlobeSpeed {
  return GLOBE_SPEEDS.some((s) => s.id === v) ? (v as GlobeSpeed) : "normal";
}

/** Camera distance multiplier limits relative to the "whole planet" distance. */
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 1.45;
/** Distance used when the camera focuses on a selected country. */
export const ZOOM_FOCUS = 0.72;

export function clampZoom(dist: number, base: number): number {
  return Math.min(base * ZOOM_MAX, Math.max(base * ZOOM_MIN, dist));
}

/** Validates the `pais` search param used by "Ver no globo": ISO 3166-1 alpha-2 only, uppercased. */
export function parseCountryParam(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(s) ? s : undefined;
}
