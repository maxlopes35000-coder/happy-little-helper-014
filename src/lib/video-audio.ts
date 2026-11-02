/** Browser-only audio helpers for automatic captions: decode → mono 16 kHz → loudness → WAV windows. */

export const CAPTION_RATE = 16000;

/** Decodes a media file and returns mono 16 kHz samples (null when the file has no audio track). */
export async function decodeMono16k(blob: Blob): Promise<Float32Array | null> {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.ceil(buf.duration * CAPTION_RATE);
    if (frames < CAPTION_RATE * 0.2) return null;
    const off = new OfflineAudioContext(1, frames, CAPTION_RATE);
    const src = off.createBufferSource();
    src.buffer = buf;
    src.connect(off.destination);
    src.start();
    const out = await off.startRendering();
    return out.getChannelData(0);
  } catch {
    return null;
  } finally {
    void ctx.close();
  }
}

/** Root-mean-square loudness per frame. */
export function rmsEnvelope(samples: Float32Array, frameSec = 0.05): number[] {
  const size = Math.max(1, Math.round(frameSec * CAPTION_RATE));
  const out: number[] = [];
  for (let i = 0; i < samples.length; i += size) {
    let s = 0;
    const end = Math.min(samples.length, i + size);
    for (let j = i; j < end; j++) s += samples[j]! * samples[j]!;
    out.push(Math.sqrt(s / (end - i)));
  }
  return out;
}

/** 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, rate = CAPTION_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** Duration of a media blob, read from a hidden element. */
export function mediaDuration(url: string, kind: "video" | "audio"): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    el.preload = "metadata";
    el.onloadedmetadata = () => resolve(Number.isFinite(el.duration) ? el.duration : null);
    el.onerror = () => resolve(null);
    el.src = url;
  });
}
