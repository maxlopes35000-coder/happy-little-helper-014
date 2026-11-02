/**
 * Browser-only playback + export engine for the video editor. Draws the timeline on a canvas
 * at full export resolution; the screen scales it with CSS. Export records that same canvas
 * (plus the mixed audio) in real time with MediaRecorder — nothing is sent to a server.
 */
import { ASPECTS, audioAt, locate, pickExportMime, textsAt, totalDuration, type Aspect, type MediaKind, type TextItem, type Timeline } from "@/services/video-timeline";

type Media = { kind: MediaKind; el: HTMLVideoElement | HTMLImageElement | HTMLAudioElement; gain?: GainNode };

export class VideoEngine {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private media = new Map<string, Media>();
  private timeline: Timeline = { version: 1, clips: [], texts: [], audio: [] };
  private audioCtx: AudioContext | null = null;
  private speakers: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private raf = 0;
  private t0 = 0;
  private startAt = 0;
  time = 0;
  playing = false;
  onTime: (t: number) => void = () => {};
  onEnded: () => void = () => {};

  constructor(canvas: HTMLCanvasElement, aspect: Aspect) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas_unavailable");
    this.ctx = ctx;
    this.setAspect(aspect);
  }

  setAspect(aspect: Aspect) {
    const { w, h } = ASPECTS[aspect];
    this.canvas.width = w;
    this.canvas.height = h;
    this.draw();
  }

  setTimeline(t: Timeline) {
    this.timeline = t;
    if (!this.playing) this.syncMedia(false);
    this.draw();
  }

  hasMedia(assetId: string) { return this.media.has(assetId); }

  addMedia(assetId: string, kind: MediaKind, url: string) {
    if (this.media.has(assetId)) return;
    let el: Media["el"];
    if (kind === "image") {
      const img = new Image();
      img.onload = () => this.draw();
      img.src = url;
      el = img;
    } else {
      const m = document.createElement(kind);
      m.preload = "auto";
      if (m instanceof HTMLVideoElement) m.playsInline = true;
      m.src = url;
      if (m instanceof HTMLVideoElement) { m.onloadeddata = () => this.draw(); m.onseeked = () => { if (!this.playing) this.draw(); }; }
      el = m;
    }
    const entry: Media = { kind, el };
    this.media.set(assetId, entry);
    this.connect(entry);
  }

  private ensureAudio() {
    if (this.audioCtx) { void this.audioCtx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AC();
    this.speakers = this.audioCtx.createGain();
    this.speakers.connect(this.audioCtx.destination);
    this.recordDest = this.audioCtx.createMediaStreamDestination();
    for (const m of this.media.values()) this.connect(m);
  }

  private connect(m: Media) {
    if (!this.audioCtx || !this.speakers || !this.recordDest || m.gain || m.kind === "image") return;
    const src = this.audioCtx.createMediaElementSource(m.el as HTMLMediaElement);
    m.gain = this.audioCtx.createGain();
    src.connect(m.gain);
    m.gain.connect(this.speakers);
    m.gain.connect(this.recordDest);
  }

  seek(t: number) {
    this.time = Math.max(0, Math.min(totalDuration(this.timeline), t));
    if (this.playing) { this.startAt = this.time; this.t0 = performance.now(); }
    this.syncMedia(this.playing, true);
    this.draw();
    this.onTime(this.time);
  }

  play() {
    const total = totalDuration(this.timeline);
    if (total <= 0) return;
    this.ensureAudio();
    if (this.time >= total - 0.05) this.time = 0;
    this.playing = true;
    this.startAt = this.time;
    this.t0 = performance.now();
    this.syncMedia(true, true);
    const tick = () => {
      if (!this.playing) return;
      const total = totalDuration(this.timeline);
      this.time = Math.min(total, this.startAt + (performance.now() - this.t0) / 1000);
      this.syncMedia(true);
      this.draw();
      this.onTime(this.time);
      if (this.time >= total) { this.pause(); this.onEnded(); return; }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    for (const m of this.media.values()) if (m.kind !== "image") (m.el as HTMLMediaElement).pause();
  }

  /** Keeps every video/audio element at the right second; only what is on the timeline now plays. */
  private syncMedia(playing: boolean, force = false) {
    const active = new Map<HTMLMediaElement, { local: number; volume: number }>();
    const hit = locate(this.timeline, this.time);
    if (hit) {
      const m = this.media.get(hit.clip.assetId);
      if (m && m.kind === "video") active.set(m.el as HTMLMediaElement, { local: hit.local, volume: hit.clip.volume });
    }
    for (const { item, local } of audioAt(this.timeline, this.time)) {
      const m = this.media.get(item.assetId);
      if (m && m.kind !== "image") active.set(m.el as HTMLMediaElement, { local, volume: item.volume });
    }
    for (const m of this.media.values()) {
      if (m.kind === "image") continue;
      const el = m.el as HTMLMediaElement;
      const a = active.get(el);
      if (!a) { if (!el.paused) el.pause(); continue; }
      if (m.gain) m.gain.gain.value = a.volume; else el.volume = Math.min(1, a.volume);
      if (force || Math.abs(el.currentTime - a.local) > 0.3) { try { el.currentTime = a.local; } catch { /* not ready */ } }
      if (playing && el.paused) void el.play().catch(() => {});
      if (!playing && !el.paused) el.pause();
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    const hit = locate(this.timeline, this.time);
    if (hit) {
      const m = this.media.get(hit.clip.assetId);
      const el = m?.el;
      const sw = el instanceof HTMLVideoElement ? el.videoWidth : el instanceof HTMLImageElement ? el.naturalWidth : 0;
      const sh = el instanceof HTMLVideoElement ? el.videoHeight : el instanceof HTMLImageElement ? el.naturalHeight : 0;
      if (el && sw && sh) {
        const f = hit.clip.filters;
        ctx.filter = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%)`;
        const into = this.time - hit.start;
        if (hit.clip.fadeIn && into < 0.4) ctx.globalAlpha = Math.max(0, into / 0.4);
        const scale = hit.clip.fit === "cover" ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
        const dw = sw * scale, dh = sh * scale;
        if (hit.clip.fit === "contain") {
          // Blurred fill behind letterboxed media, like social apps do.
          ctx.save();
          ctx.filter = `${ctx.filter} blur(40px) brightness(60%)`;
          const s2 = Math.max(w / sw, h / sh);
          ctx.drawImage(el as CanvasImageSource, (w - sw * s2) / 2, (h - sh * s2) / 2, sw * s2, sh * s2);
          ctx.restore();
        }
        ctx.drawImage(el as CanvasImageSource, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
    }
    ctx.restore();
    for (const t of textsAt(this.timeline, this.time)) this.drawText(t);
  }

  private drawText(t: TextItem) {
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    const into = this.time - t.start, left = t.end - this.time;
    let scale = 1, alpha = 1;
    if (t.animation === "pop" && into < 0.18) scale = 0.7 + 0.3 * (into / 0.18);
    if (t.animation === "fade") alpha = Math.min(1, into / 0.25, left / 0.25);
    const px = Math.round(t.size * h);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `700 ${px}px "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrap(ctx, t.text, w * 0.86);
    const lh = px * 1.18;
    const cx = t.x * w, cy = t.y * h;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const top = -((lines.length - 1) * lh) / 2;
    lines.forEach((line, i) => {
      const y = top + i * lh;
      if (t.box) {
        const tw = ctx.measureText(line).width;
        ctx.fillStyle = "rgba(0,0,0,0.62)";
        roundRect(ctx, -tw / 2 - px * 0.35, y - lh / 2, tw + px * 0.7, lh, px * 0.22);
        ctx.fill();
      } else {
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(2, px * 0.14);
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(line, 0, y);
      }
      ctx.fillStyle = t.color;
      ctx.fillText(line, 0, y);
    });
    ctx.restore();
  }

  /** Records the whole timeline in real time. Resolves with the file, or null when cancelled. */
  async export(onProgress: (p: number) => void, signal: AbortSignal): Promise<{ blob: Blob; ext: "mp4" | "webm" } | null> {
    const fmt = pickExportMime((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
    if (!fmt) throw new Error("export_unsupported");
    this.pause();
    this.ensureAudio();
    const stream = this.canvas.captureStream(30);
    for (const tr of this.recordDest?.stream.getAudioTracks() ?? []) stream.addTrack(tr);
    const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    if (this.speakers) this.speakers.gain.value = 0;
    const total = totalDuration(this.timeline);
    const finished = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
    const prevTime = this.onTime, prevEnded = this.onEnded;
    let cancelled = false;
    this.seek(0);
    await new Promise((r) => setTimeout(r, 300)); // let the first frame land
    rec.start(500);
    this.onTime = (t) => { prevTime(t); onProgress(total ? t / total : 0); };
    this.onEnded = () => { if (rec.state !== "inactive") rec.stop(); };
    const abort = () => { cancelled = true; this.pause(); if (rec.state !== "inactive") rec.stop(); };
    signal.addEventListener("abort", abort, { once: true });
    this.play();
    await finished;
    signal.removeEventListener("abort", abort);
    this.onTime = prevTime;
    this.onEnded = prevEnded;
    if (this.speakers) this.speakers.gain.value = 1;
    for (const tr of stream.getVideoTracks()) tr.stop();
    if (cancelled) return null;
    return { blob: new Blob(chunks, { type: fmt.mime.split(";")[0] ?? fmt.mime }), ext: fmt.ext };
  }

  destroy() {
    this.pause();
    for (const m of this.media.values()) if (m.kind !== "image") { (m.el as HTMLMediaElement).removeAttribute("src"); (m.el as HTMLMediaElement).load(); }
    this.media.clear();
    void this.audioCtx?.close();
  }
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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
