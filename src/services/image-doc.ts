/**
 * Image editor document — pure functions (no DOM). Saved as creator_projects.timeline when kind = 'image'.
 * Positions are fractions of the canvas (x/y = layer center, w = width / canvas width), so a design
 * survives a format change.
 */
import { ASPECTS, type Aspect } from "./video-timeline";

export type LayerFilters = { brightness: number; contrast: number; saturation: number; blur: number };
type Base = { id: string; x: number; y: number; w: number; rotation: number; opacity: number; hidden: boolean; name: string };
export type ImageLayer = Base & { type: "image"; assetId: string; /** height / width of the source */ ar: number; flipX: boolean; filters: LayerFilters; radius: number; shadow: boolean };
export type TextLayer = Base & { type: "text"; text: string; size: number; color: string; weight: 400 | 700 | 900; align: "left" | "center" | "right"; box: boolean; boxColor: string; stroke: boolean; uppercase: boolean };
export type ShapeLayer = Base & { type: "shape"; shape: "rect" | "circle" | "pill"; /** height / width */ ar: number; color: string };
export type Layer = ImageLayer | TextLayer | ShapeLayer;
export type ImageDoc = { version: 1; background: string; layers: Layer[] };

export const EMPTY_DOC: ImageDoc = { version: 1, background: "#0D0E12", layers: [] };
export const DEFAULT_LAYER_FILTERS: LayerFilters = { brightness: 100, contrast: 100, saturation: 100, blur: 0 };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** Adds an image fitted inside the canvas (cover = fill the whole frame). */
export function addImageLayer(doc: ImageDoc, id: string, assetId: string, srcW: number, srcH: number, aspect: Aspect, mode: "contain" | "cover" = "contain", name = "Imagem"): ImageDoc {
  const { w: cw, h: ch } = ASPECTS[aspect];
  const ar = srcH / srcW;
  const fitW = mode === "cover" ? Math.max(1, (ch / ar) / cw) : Math.min(1, (ch / ar) / cw) * 0.9;
  const layer: ImageLayer = { id, type: "image", name, assetId, ar: r4(ar), x: 0.5, y: 0.5, w: r4(fitW), rotation: 0, opacity: 1, hidden: false, flipX: false, filters: { ...DEFAULT_LAYER_FILTERS }, radius: 0, shadow: false };
  return { ...doc, layers: [...doc.layers, layer] };
}

export const TEXT_STYLES = {
  titulo: { size: 0.075, color: "#FFFFFF", weight: 900, box: false, boxColor: "#FF0033", stroke: true, uppercase: true },
  oferta: { size: 0.06, color: "#FFFFFF", weight: 900, box: true, boxColor: "#FF0033", stroke: false, uppercase: true },
  texto: { size: 0.035, color: "#FFFFFF", weight: 400, box: false, boxColor: "#000000", stroke: false, uppercase: false },
  preco: { size: 0.09, color: "#FFE14D", weight: 900, box: false, boxColor: "#000000", stroke: true, uppercase: false },
} as const;

export function addTextLayer(doc: ImageDoc, id: string, text: string, style: keyof typeof TEXT_STYLES = "titulo", y = 0.2): ImageDoc {
  const s = TEXT_STYLES[style];
  const layer: TextLayer = { id, type: "text", name: text.slice(0, 24) || "Texto", text, x: 0.5, y, w: 0.86, rotation: 0, opacity: 1, hidden: false, align: "center", ...s };
  return { ...doc, layers: [...doc.layers, layer] };
}

export function addShapeLayer(doc: ImageDoc, id: string, shape: ShapeLayer["shape"], color = "#FF0033"): ImageDoc {
  const ar = shape === "circle" ? 1 : shape === "pill" ? 0.28 : 0.6;
  const layer: ShapeLayer = { id, type: "shape", name: shape === "circle" ? "Círculo" : shape === "pill" ? "Selo" : "Retângulo", shape, ar, color, x: 0.5, y: 0.5, w: shape === "circle" ? 0.3 : 0.5, rotation: 0, opacity: 1, hidden: false };
  return { ...doc, layers: [...doc.layers, layer] };
}

export function updateLayer(doc: ImageDoc, id: string, patch: Partial<Layer>): ImageDoc {
  return {
    ...doc,
    layers: doc.layers.map((l) => {
      if (l.id !== id) return l;
      const n = { ...l, ...patch } as Layer;
      n.x = clamp(n.x, -0.5, 1.5); n.y = clamp(n.y, -0.5, 1.5); n.w = clamp(n.w, 0.02, 4);
      n.opacity = clamp(n.opacity, 0, 1); n.rotation = ((n.rotation % 360) + 360) % 360;
      if (n.type === "text") { n.size = clamp(n.size, 0.01, 0.3); n.text = n.text.slice(0, 400); }
      return n;
    }),
  };
}

export function removeLayer(doc: ImageDoc, id: string): ImageDoc {
  return { ...doc, layers: doc.layers.filter((l) => l.id !== id) };
}

export function duplicateLayer(doc: ImageDoc, id: string, newId: string): ImageDoc {
  const i = doc.layers.findIndex((l) => l.id === id);
  if (i < 0) return doc;
  const copy = { ...doc.layers[i]!, id: newId, x: doc.layers[i]!.x + 0.03, y: doc.layers[i]!.y + 0.03 } as Layer;
  const layers = [...doc.layers];
  layers.splice(i + 1, 0, copy);
  return { ...doc, layers };
}

/** Moves a layer up (+1, toward the front) or down (-1). */
export function reorderLayer(doc: ImageDoc, id: string, dir: 1 | -1 | "front" | "back"): ImageDoc {
  const i = doc.layers.findIndex((l) => l.id === id);
  if (i < 0) return doc;
  const layers = [...doc.layers];
  const [l] = layers.splice(i, 1);
  const to = dir === "front" ? layers.length : dir === "back" ? 0 : clamp(i + dir, 0, layers.length);
  layers.splice(to, 0, l!);
  return { ...doc, layers };
}

/** Height of a layer as a fraction of canvas height (text height is measured by the renderer and passed in). */
export function layerHeight(l: Layer, aspect: Aspect, textHeight = 0.1): number {
  const { w: cw, h: ch } = ASPECTS[aspect];
  if (l.type === "text") return textHeight;
  return (l.w * cw * l.ar) / ch;
}

/** Topmost visible layer under the point (fractions of the canvas), honoring rotation. */
export function hitTest(doc: ImageDoc, aspect: Aspect, px: number, py: number, textHeights: Record<string, number> = {}): Layer | null {
  const { w: cw, h: ch } = ASPECTS[aspect];
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const l = doc.layers[i]!;
    if (l.hidden) continue;
    const hw = (l.w * cw) / 2, hh = (layerHeight(l, aspect, textHeights[l.id]) * ch) / 2;
    const dx = (px - l.x) * cw, dy = (py - l.y) * ch;
    const a = (-l.rotation * Math.PI) / 180;
    const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(rx) <= hw && Math.abs(ry) <= hh) return l;
  }
  return null;
}

/** Snaps a center to the canvas middle/edges when within `tol`; returns guides to draw. */
export function snap(x: number, y: number, halfW: number, halfH: number, tol = 0.012): { x: number; y: number; guides: { v: number[]; h: number[] } } {
  const guides = { v: [] as number[], h: [] as number[] };
  const tryX = [[0.5, 0.5], [halfW, 0], [1 - halfW, 1]] as const;
  const tryY = [[0.5, 0.5], [halfH, 0], [1 - halfH, 1]] as const;
  let nx = x, ny = y;
  for (const [c, g] of tryX) if (Math.abs(x - c) < tol) { nx = c; guides.v.push(g); break; }
  for (const [c, g] of tryY) if (Math.abs(y - c) < tol) { ny = c; guides.h.push(g); break; }
  return { x: nx, y: ny, guides };
}

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const o = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function parseImageDoc(raw: unknown, assetIds: Set<string>): ImageDoc {
  const r = o(raw);
  const layers: Layer[] = [];
  for (const item of Array.isArray(r.layers) ? r.layers : []) {
    const l = o(item);
    const id = str(l.id);
    if (!id) continue;
    const base = { id, name: str(l.name, "Camada").slice(0, 40), x: num(l.x, 0.5), y: num(l.y, 0.5), w: clamp(num(l.w, 0.5), 0.02, 4), rotation: num(l.rotation, 0), opacity: clamp(num(l.opacity, 1), 0, 1), hidden: l.hidden === true };
    if (l.type === "image" && assetIds.has(str(l.assetId))) {
      const f = o(l.filters);
      layers.push({ ...base, type: "image", assetId: str(l.assetId), ar: clamp(num(l.ar, 1), 0.05, 20), flipX: l.flipX === true, radius: clamp(num(l.radius, 0), 0, 0.5), shadow: l.shadow === true, filters: { brightness: clamp(num(f.brightness, 100), 0, 200), contrast: clamp(num(f.contrast, 100), 0, 200), saturation: clamp(num(f.saturation, 100), 0, 200), blur: clamp(num(f.blur, 0), 0, 30) } });
    } else if (l.type === "text" && str(l.text)) {
      layers.push({ ...base, type: "text", text: str(l.text).slice(0, 400), size: clamp(num(l.size, 0.05), 0.01, 0.3), color: hex(l.color, "#FFFFFF"), weight: l.weight === 400 || l.weight === 700 ? l.weight : 900, align: l.align === "left" || l.align === "right" ? l.align : "center", box: l.box === true, boxColor: hex(l.boxColor, "#FF0033"), stroke: l.stroke === true, uppercase: l.uppercase === true });
    } else if (l.type === "shape") {
      layers.push({ ...base, type: "shape", shape: l.shape === "circle" || l.shape === "pill" ? l.shape : "rect", ar: clamp(num(l.ar, 0.6), 0.05, 20), color: hex(l.color, "#FF0033") });
    }
  }
  return { version: 1, background: hex(r.background, EMPTY_DOC.background), layers };
}
