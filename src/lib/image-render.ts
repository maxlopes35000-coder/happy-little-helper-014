/** Browser-only renderer for the image editor document. Returns measured text heights (fraction of canvas height) for hit-testing. */
import { ASPECTS, type Aspect } from "@/services/video-timeline";
import type { ImageDoc, Layer } from "@/services/image-doc";

export type ImageSource = HTMLImageElement | ImageBitmap;

export function renderDoc(ctx: CanvasRenderingContext2D, doc: ImageDoc, aspect: Aspect, images: Map<string, ImageSource>, opts: { transparent?: boolean } = {}): Record<string, number> {
  const { w: cw, h: ch } = ASPECTS[aspect];
  const heights: Record<string, number> = {};
  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  if (!opts.transparent) { ctx.fillStyle = doc.background; ctx.fillRect(0, 0, cw, ch); }
  for (const l of doc.layers) {
    if (l.type === "text") heights[l.id] = measureText(ctx, l, cw) / ch;
    if (l.hidden) continue;
    ctx.save();
    ctx.translate(l.x * cw, l.y * ch);
    ctx.rotate((l.rotation * Math.PI) / 180);
    ctx.globalAlpha = l.opacity;
    drawLayer(ctx, l, cw, ch, images);
    ctx.restore();
  }
  ctx.restore();
  return heights;
}

function drawLayer(ctx: CanvasRenderingContext2D, l: Layer, cw: number, ch: number, images: Map<string, ImageSource>) {
  const w = l.w * cw;
  if (l.type === "image") {
    const img = images.get(l.assetId);
    const h = w * l.ar;
    if (!img) { ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(-w / 2, -h / 2, w, h); return; }
    const f = l.filters;
    if (l.shadow) { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = w * 0.06; ctx.shadowOffsetY = w * 0.02; }
    ctx.filter = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%)${f.blur ? ` blur(${(f.blur / 1000) * cw}px)` : ""}`;
    if (l.flipX) ctx.scale(-1, 1);
    if (l.radius > 0) {
      ctx.beginPath();
      roundRect(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * l.radius);
      if (l.shadow) { ctx.fillStyle = "#000"; ctx.fill(); ctx.shadowColor = "transparent"; }
      ctx.clip();
    }
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    return;
  }
  if (l.type === "shape") {
    const h = w * l.ar;
    ctx.fillStyle = l.color;
    ctx.beginPath();
    if (l.shape === "circle") ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    else roundRect(ctx, -w / 2, -h / 2, w, h, l.shape === "pill" ? h / 2 : Math.min(w, h) * 0.06);
    ctx.fill();
    return;
  }
  const px = l.size * ch;
  ctx.font = `${l.weight} ${px}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = l.align;
  const lines = wrap(ctx, l.uppercase ? l.text.toUpperCase() : l.text, w);
  const lh = px * 1.12;
  const total = lines.length * lh;
  const ax = l.align === "left" ? -w / 2 : l.align === "right" ? w / 2 : 0;
  if (l.box) {
    const pad = px * 0.35;
    const widest = Math.max(...lines.map((s) => ctx.measureText(s).width));
    const bx = l.align === "left" ? -w / 2 - pad : l.align === "right" ? w / 2 - widest - pad : -widest / 2 - pad;
    ctx.fillStyle = l.boxColor;
    ctx.beginPath();
    roundRect(ctx, bx, -total / 2 - pad * 0.6, widest + pad * 2, total + pad * 1.2, px * 0.25);
    ctx.fill();
  }
  lines.forEach((line, i) => {
    const y = -total / 2 + lh / 2 + i * lh;
    if (l.stroke) { ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, px * 0.12); ctx.strokeStyle = "rgba(0,0,0,0.9)"; ctx.strokeText(line, ax, y); }
    ctx.fillStyle = l.color;
    ctx.fillText(line, ax, y);
  });
}

function measureText(ctx: CanvasRenderingContext2D, l: Extract<Layer, { type: "text" }>, cw: number): number {
  const ch = ctx.canvas.height;
  const px = l.size * ch;
  ctx.save();
  ctx.font = `${l.weight} ${px}px "Space Grotesk", system-ui, sans-serif`;
  const n = wrap(ctx, l.uppercase ? l.text.toUpperCase() : l.text, l.w * cw).length;
  ctx.restore();
  return n * px * 1.12 + (l.box ? px * 0.84 : 0);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && ctx.measureText(next).width > max) { out.push(cur); cur = word; } else cur = next;
    }
    out.push(cur);
  }
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image_load_failed"));
    img.src = url;
  });
}
