// Optional synthesized sounds (WebAudio, no files). Off by default; only plays after the person turns it on.
let ctx: AudioContext | null = null;
let enabled = false;
export const soundOn = () => enabled;
export function setSound(on: boolean) {
  enabled = on;
  if (on && !ctx) { try { ctx = new AudioContext(); } catch { enabled = false; } }
  try { sessionStorage.setItem("cmd-som", on ? "1" : "0"); } catch { /* ignore */ }
}
export function whoosh() {
  if (!enabled || !ctx) return;
  const len = ctx.sampleRate * 0.7, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
  f.frequency.setValueAtTime(300, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.6);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export function tick() {
  if (!enabled || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = 1800; o.type = "square";
  g.gain.setValueAtTime(0.025, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.06);
}
