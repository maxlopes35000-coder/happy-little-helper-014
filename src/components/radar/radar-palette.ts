import type { PointColor } from "@/services/radar/globe-points";

/** Reads the Radar tokens from CSS so the 3D/2D globe follows the design system (no hardcoded colors). */
export type RadarPalette = { bg: string; surface: string; silver: string; silverBright: string; muted: string; attention: string; positive: string; info: string };

const FALLBACK: RadarPalette = { bg: "#050507", surface: "#0B0C10", silver: "#C9CED6", silverBright: "#F2F5FA", muted: "#8C929C", attention: "#FF9F1C", positive: "#2FBF71", info: "#7AA2F7" };

export function readRadarPalette(): RadarPalette {
  if (typeof document === "undefined") return FALLBACK;
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => css.getPropertyValue(name).trim() || fb;
  return {
    bg: v("--radar-bg", FALLBACK.bg), surface: v("--radar-surface", FALLBACK.surface), silver: v("--radar-silver", FALLBACK.silver),
    silverBright: v("--radar-silver-bright", FALLBACK.silverBright), muted: v("--radar-muted", FALLBACK.muted),
    attention: v("--radar-attention", FALLBACK.attention), positive: v("--radar-positive", FALLBACK.positive), info: v("--radar-info", FALLBACK.info),
  };
}

export function pointHex(color: PointColor, p: RadarPalette): string {
  return color === "verde" ? p.positive : color === "ambar" ? p.attention : color === "azul" ? p.info : p.silverBright;
}

export function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
