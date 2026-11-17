/** Pure: Igloo-style "decode" frame — settled letters stay, the rest show glyphs. Spaces never scramble. */
export const GLYPHS = "▓▒░█<>/\\|=+*#NINJAPROMAX01";
export function decodeFrame(target: string, progress: number, seed: number): string {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 1));
  const settled = Math.floor(target.length * p);
  let out = "";
  for (let i = 0; i < target.length; i++) {
    const ch = target[i]!;
    out += i < settled || ch.trim() === "" ? ch : GLYPHS[Math.abs((i * 31 + seed * 17) % GLYPHS.length)]!;
  }
  return out;
}
