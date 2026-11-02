/**
 * Video editor timeline — pure functions only (no DOM). The browser compositor and the
 * editor screen read/write this shape; it is saved as JSON on creator_projects.timeline.
 */

export type Aspect = "9:16" | "1:1" | "4:5" | "16:9";
export const ASPECTS: Record<Aspect, { w: number; h: number; label: string; use: string }> = {
  "9:16": { w: 1080, h: 1920, label: "9:16", use: "Reels, TikTok, Shorts" },
  "1:1": { w: 1080, h: 1080, label: "1:1", use: "Feed quadrado" },
  "4:5": { w: 1080, h: 1350, label: "4:5", use: "Feed e anúncios" },
  "16:9": { w: 1920, h: 1080, label: "16:9", use: "YouTube" },
};
export const isAspect = (v: unknown): v is Aspect => typeof v === "string" && v in ASPECTS;

export type MediaKind = "video" | "image" | "audio";
export type EditorAsset = { id: string; kind: MediaKind; name: string; path: string; duration: number | null };

export type ClipFilters = { brightness: number; contrast: number; saturation: number };
export type VideoClip = {
  id: string;
  assetId: string;
  /** Source in/out points in seconds. Images use 0..duration. */
  in: number;
  out: number;
  volume: number;
  fit: "cover" | "contain";
  fadeIn: boolean;
  filters: ClipFilters;
};
export type TextRole = "text" | "caption";
export type TextItem = {
  id: string;
  role: TextRole;
  text: string;
  start: number;
  end: number;
  /** Center position, 0..1 of the frame. */
  x: number;
  y: number;
  /** Font size as a fraction of the frame height. */
  size: number;
  color: string;
  box: boolean;
  animation: "none" | "pop" | "fade";
};
export type AudioItem = { id: string; assetId: string; kind: "music" | "narration"; start: number; in: number; out: number; volume: number };
export type Timeline = { version: 1; clips: VideoClip[]; texts: TextItem[]; audio: AudioItem[] };

export const EMPTY_TIMELINE: Timeline = { version: 1, clips: [], texts: [], audio: [] };
export const DEFAULT_FILTERS: ClipFilters = { brightness: 100, contrast: 100, saturation: 100 };
export const MIN_CLIP = 0.1;
export const IMAGE_DEFAULT_SECONDS = 3;

const round = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const clipDuration = (c: { in: number; out: number }) => round(c.out - c.in);

export function clipStarts(t: Timeline): number[] {
  const starts: number[] = [];
  let acc = 0;
  for (const c of t.clips) { starts.push(round(acc)); acc += clipDuration(c); }
  return starts;
}

/** Video length = sum of clips; with no clips, the furthest text/audio end. */
export function totalDuration(t: Timeline): number {
  const clips = t.clips.reduce((s, c) => s + clipDuration(c), 0);
  if (clips > 0) return round(clips);
  const ends = [...t.texts.map((x) => x.end), ...t.audio.map((a) => a.start + clipDuration(a))];
  return round(Math.max(0, ...ends));
}

/** Which clip is on screen at `time`, and the matching source second. */
export function locate(t: Timeline, time: number): { index: number; clip: VideoClip; start: number; local: number } | null {
  let acc = 0;
  for (let i = 0; i < t.clips.length; i++) {
    const c = t.clips[i]!;
    const d = clipDuration(c);
    const last = i === t.clips.length - 1;
    if (time >= acc && (time < acc + d || (last && time <= acc + d))) return { index: i, clip: c, start: round(acc), local: round(c.in + (time - acc)) };
    acc += d;
  }
  return null;
}

export function textsAt(t: Timeline, time: number): TextItem[] {
  return t.texts.filter((x) => time >= x.start && time < x.end);
}

export function audioAt(t: Timeline, time: number): { item: AudioItem; local: number }[] {
  return t.audio.filter((a) => time >= a.start && time < a.start + clipDuration(a)).map((item) => ({ item, local: round(item.in + (time - item.start)) }));
}

export function newClip(id: string, asset: EditorAsset): VideoClip {
  const duration = asset.kind === "image" ? IMAGE_DEFAULT_SECONDS : Math.max(MIN_CLIP, asset.duration ?? IMAGE_DEFAULT_SECONDS);
  return { id, assetId: asset.id, in: 0, out: round(duration), volume: 1, fit: "cover", fadeIn: false, filters: { ...DEFAULT_FILTERS } };
}

/** Cuts the clip under `time` in two. Returns the same timeline when the cut would leave a piece shorter than MIN_CLIP. */
export function splitAt(t: Timeline, time: number, newId: string): Timeline {
  const hit = locate(t, time);
  if (!hit) return t;
  const { clip, local, index } = hit;
  if (local - clip.in < MIN_CLIP || clip.out - local < MIN_CLIP) return t;
  const left = { ...clip, out: local };
  const right = { ...clip, id: newId, in: local, fadeIn: false };
  const clips = [...t.clips.slice(0, index), left, right, ...t.clips.slice(index + 1)];
  return { ...t, clips };
}

/** Sets in/out, kept inside the source length (images: any length up to 60 s). */
export function trimClip(t: Timeline, id: string, next: { in?: number; out?: number }, sourceDuration: number | null): Timeline {
  return {
    ...t,
    clips: t.clips.map((c) => {
      if (c.id !== id) return c;
      const max = sourceDuration ?? 60;
      let a = round(clamp(next.in ?? c.in, 0, max - MIN_CLIP));
      let b = round(clamp(next.out ?? c.out, a + MIN_CLIP, max));
      if (b - a < MIN_CLIP) { b = round(a + MIN_CLIP); if (b > max) { b = max; a = round(max - MIN_CLIP); } }
      return { ...c, in: a, out: b };
    }),
  };
}

export function moveClip(t: Timeline, id: string, toIndex: number): Timeline {
  const from = t.clips.findIndex((c) => c.id === id);
  if (from < 0) return t;
  const clips = [...t.clips];
  const [c] = clips.splice(from, 1);
  clips.splice(clamp(toIndex, 0, clips.length), 0, c!);
  return { ...t, clips };
}

export function updateClip(t: Timeline, id: string, patch: Partial<Omit<VideoClip, "id" | "assetId" | "in" | "out">>): Timeline {
  return { ...t, clips: t.clips.map((c) => (c.id === id ? { ...c, ...patch, volume: clamp(patch.volume ?? c.volume, 0, 2) } : c)) };
}

export function duplicateClip(t: Timeline, id: string, newId: string): Timeline {
  const i = t.clips.findIndex((c) => c.id === id);
  if (i < 0) return t;
  const clips = [...t.clips];
  clips.splice(i + 1, 0, { ...t.clips[i]!, id: newId });
  return { ...t, clips };
}

export function removeItem(t: Timeline, id: string): Timeline {
  return { ...t, clips: t.clips.filter((c) => c.id !== id), texts: t.texts.filter((x) => x.id !== id), audio: t.audio.filter((a) => a.id !== id) };
}

export const TEXT_PRESETS: Record<"titulo" | "destaque" | "legenda", Omit<TextItem, "id" | "text" | "start" | "end" | "role">> = {
  titulo: { x: 0.5, y: 0.2, size: 0.06, color: "#FFFFFF", box: false, animation: "pop" },
  destaque: { x: 0.5, y: 0.5, size: 0.075, color: "#FFE14D", box: true, animation: "pop" },
  legenda: { x: 0.5, y: 0.78, size: 0.042, color: "#FFFFFF", box: true, animation: "none" },
};

export function addText(t: Timeline, id: string, text: string, start: number, preset: keyof typeof TEXT_PRESETS = "titulo", seconds = 2.5): Timeline {
  const total = Math.max(totalDuration(t), start + seconds);
  const s = round(clamp(start, 0, Math.max(0, total - MIN_CLIP)));
  return { ...t, texts: [...t.texts, { id, role: "text", text, start: s, end: round(Math.min(total, s + seconds)), ...TEXT_PRESETS[preset] }] };
}

export function updateText(t: Timeline, id: string, patch: Partial<Omit<TextItem, "id">>): Timeline {
  return {
    ...t,
    texts: t.texts.map((x) => {
      if (x.id !== id) return x;
      const n = { ...x, ...patch };
      const start = round(Math.max(0, n.start));
      const end = round(Math.max(start + MIN_CLIP, n.end));
      return { ...n, start, end, x: clamp(n.x, 0, 1), y: clamp(n.y, 0, 1), size: clamp(n.size, 0.015, 0.2), text: n.text.slice(0, 300) };
    }),
  };
}

export function addAudio(t: Timeline, id: string, asset: EditorAsset, start: number, kind: AudioItem["kind"]): Timeline {
  const d = Math.max(MIN_CLIP, asset.duration ?? 0);
  return { ...t, audio: [...t.audio, { id, assetId: asset.id, kind, start: round(Math.max(0, start)), in: 0, out: round(d), volume: kind === "music" ? 0.5 : 1 }] };
}

export function updateAudio(t: Timeline, id: string, patch: Partial<Pick<AudioItem, "start" | "in" | "out" | "volume">>, sourceDuration: number | null): Timeline {
  return {
    ...t,
    audio: t.audio.map((a) => {
      if (a.id !== id) return a;
      const max = sourceDuration ?? a.out;
      const i = round(clamp(patch.in ?? a.in, 0, max - MIN_CLIP));
      const o = round(clamp(patch.out ?? a.out, i + MIN_CLIP, max));
      return { ...a, start: round(Math.max(0, patch.start ?? a.start)), in: i, out: o, volume: clamp(patch.volume ?? a.volume, 0, 2) };
    }),
  };
}

// ───────────── Automatic captions ─────────────

/**
 * Splits a loudness envelope into speech windows for transcription. The transcription service
 * returns no timestamps, so each window is transcribed alone and its text keeps the window's
 * real time range. Cuts land on the quietest frame between minSec and maxSec.
 */
export function speechWindows(rms: number[], frameSec: number, opts: { minSec?: number; maxSec?: number; silence?: number } = {}): { start: number; end: number; silent: boolean }[] {
  const minF = Math.max(1, Math.round((opts.minSec ?? 1.2) / frameSec));
  const maxF = Math.max(minF + 1, Math.round((opts.maxSec ?? 6) / frameSec));
  const silence = opts.silence ?? 0.015;
  const out: { start: number; end: number; silent: boolean }[] = [];
  let i = 0;
  while (i < rms.length) {
    let cut = Math.min(rms.length, i + maxF);
    if (rms.length - i > maxF) {
      let best = i + minF, bestV = Infinity;
      for (let j = i + minF; j < Math.min(rms.length, i + maxF); j++) if (rms[j]! < bestV) { bestV = rms[j]!; best = j; }
      cut = best;
    }
    const slice = rms.slice(i, cut);
    out.push({ start: round(i * frameSec), end: round(cut * frameSec), silent: slice.every((v) => v < silence) });
    i = cut;
  }
  return out;
}

/** Breaks transcribed windows into short caption lines, spreading each window's time by text length. */
export function captionsFromSegments(segments: { start: number; end: number; text: string }[], makeId: () => string, maxChars = 32): TextItem[] {
  const items: TextItem[] = [];
  for (const seg of segments) {
    const words = seg.text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (!words.length || seg.end <= seg.start) continue;
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      if (cur && (cur + " " + w).length > maxChars) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) lines.push(cur);
    const totalChars = lines.reduce((s, l) => s + l.length, 0);
    let t = seg.start;
    lines.forEach((line, k) => {
      const end = k === lines.length - 1 ? seg.end : t + (seg.end - seg.start) * (line.length / totalChars);
      items.push({ id: makeId(), role: "caption", text: line, start: round(t), end: round(end), ...TEXT_PRESETS.legenda });
      t = end;
    });
  }
  return items;
}

/** Replaces the captions that overlap [from, to) with new ones. */
export function replaceCaptions(t: Timeline, from: number, to: number, captions: TextItem[]): Timeline {
  const keep = t.texts.filter((x) => x.role !== "caption" || x.end <= from || x.start >= to);
  return { ...t, texts: [...keep, ...captions].sort((a, b) => a.start - b.start) };
}

// ───────────── Loading saved JSON safely ─────────────

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function parseTimeline(raw: unknown, assetIds: Set<string>): Timeline {
  const r = obj(raw);
  const clips: VideoClip[] = (Array.isArray(r.clips) ? r.clips : []).map(obj).filter((c) => assetIds.has(str(c.assetId)) && str(c.id)).map((c) => {
    const f = obj(c.filters);
    const a = Math.max(0, num(c.in, 0));
    return { id: str(c.id), assetId: str(c.assetId), in: a, out: Math.max(a + MIN_CLIP, num(c.out, a + IMAGE_DEFAULT_SECONDS)), volume: clamp(num(c.volume, 1), 0, 2), fit: c.fit === "contain" ? "contain" : "cover", fadeIn: c.fadeIn === true, filters: { brightness: clamp(num(f.brightness, 100), 0, 200), contrast: clamp(num(f.contrast, 100), 0, 200), saturation: clamp(num(f.saturation, 100), 0, 200) } };
  });
  const texts: TextItem[] = (Array.isArray(r.texts) ? r.texts : []).map(obj).filter((x) => str(x.id) && str(x.text)).map((x) => {
    const s = Math.max(0, num(x.start, 0));
    return { id: str(x.id), role: x.role === "caption" ? "caption" : "text", text: str(x.text).slice(0, 300), start: s, end: Math.max(s + MIN_CLIP, num(x.end, s + 2)), x: clamp(num(x.x, 0.5), 0, 1), y: clamp(num(x.y, 0.5), 0, 1), size: clamp(num(x.size, 0.05), 0.015, 0.2), color: /^#[0-9a-f]{6}$/i.test(str(x.color)) ? str(x.color) : "#FFFFFF", box: x.box === true, animation: x.animation === "pop" || x.animation === "fade" ? x.animation : "none" };
  });
  const audio: AudioItem[] = (Array.isArray(r.audio) ? r.audio : []).map(obj).filter((a) => assetIds.has(str(a.assetId)) && str(a.id)).map((a) => {
    const i = Math.max(0, num(a.in, 0));
    return { id: str(a.id), assetId: str(a.assetId), kind: a.kind === "narration" ? "narration" : "music", start: Math.max(0, num(a.start, 0)), in: i, out: Math.max(i + MIN_CLIP, num(a.out, i + 1)), volume: clamp(num(a.volume, 1), 0, 2) };
  });
  return { version: 1, clips, texts, audio };
}

/** Best export format the browser can record: MP4 when supported, otherwise WebM. */
export function pickExportMime(isSupported: (mime: string) => boolean): { mime: string; ext: "mp4" | "webm" } | null {
  for (const mime of ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]) {
    if (isSupported(mime)) return { mime, ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
  }
  return null;
}

export function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toFixed(1).padStart(4, "0")}`;
}
