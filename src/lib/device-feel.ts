/** Hápticos leves (só em ações reais) e tela ligada durante a chamada de voz. Tudo opcional: onde não existir, nada acontece. */
export function haptic(kind: "tap" | "start" | "done" | "error" = "tap") {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pattern = { tap: 10, start: 18, done: [12, 40, 12], error: [30, 50, 30] }[kind];
  try { navigator.vibrate(pattern); } catch { /* sem vibração */ }
}

type Sentinel = { release: () => Promise<void> };
let lock: Sentinel | null = null;
export async function keepScreenOn(on: boolean) {
  const wl = (typeof navigator !== "undefined" ? (navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } }).wakeLock : undefined);
  if (!on) { await lock?.release().catch(() => {}); lock = null; return; }
  if (!wl || lock) return;
  try { lock = await wl.request("screen"); } catch { lock = null; }
}
