import { useEffect, useRef } from "react";
import { decodeFrame } from "@/lib/motion/decode-text";
import { useShellPreferences } from "@/lib/shell-preferences";

/** Igloo-inspired layer in NINJA style: shard wipe on route change, decoding titles, cursor reticle, scroll hairline.
 * Text is real from the first frame for screen readers (aria-label) and settles in ≤0.6s; never hides data. */
type AnimatedHeading = HTMLElement & { __ninjaOriginalText?: string };

export function IglooMotion({ pathname }: { pathname: string }) {
  const { effects, effectIntensity } = useShellPreferences();
  const on = effects === "full" && effectIntensity > 0;
  const ring = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const wipe = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = wipe.current; if (w) { w.classList.remove("is-on"); void w.offsetWidth; w.classList.add("is-on"); }
    const heads = Array.from(document.querySelectorAll<HTMLElement>(".ninja-route-view h1, .ninja-route-view h2")).filter(h => h.children.length === 0 && (h.textContent ?? "").length <= 60).slice(0, 6);
    const raf: number[] = [];
    heads.forEach((h, k) => {
      const real = h.textContent ?? ""; if (!real.trim()) return;
      h.setAttribute("aria-label", real); const start = performance.now() + k * 60; const dur = 520;
      const step = (t: number) => { const p = (t - start) / dur; h.textContent = p >= 1 ? real : decodeFrame(real, Math.max(0, p), Math.floor(t / 50)); if (p < 1) raf.push(requestAnimationFrame(step)); };
      raf.push(requestAnimationFrame(step));
      (h as AnimatedHeading).__ninjaOriginalText = real;
    });
    return () => { raf.forEach(id => id > 0 && cancelAnimationFrame(id)); heads.forEach(h => { const heading = h as AnimatedHeading; if (heading.__ninjaOriginalText) h.textContent = heading.__ninjaOriginalText; }); };
  }, [pathname, on]);

  useEffect(() => {
    if (!on) return;
    const fine = matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = 0, y = 0, rx = 0, ry = 0, id = 0, big = false;
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; big = !!(e.target as Element)?.closest?.("a,button,[role=button],input,select,textarea"); };
    const loop = () => { rx += (x - rx) * 0.35; ry += (y - ry) * 0.35; const r = ring.current; if (r) { r.style.transform = `translate3d(${rx}px,${ry}px,0) scale(${big ? 1.8 : 1})`; } id = requestAnimationFrame(loop); };
    const scroll = () => { const b = bar.current; const max = document.documentElement.scrollHeight - innerHeight; if (b) b.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`; };
    let card: HTMLElement | null = null;
    const tilt = (e: PointerEvent) => {
      const el = (e.target as Element)?.closest?.<HTMLElement>(".ninja-route-view section, .ninja-route-view article, .ninja-route-view [data-slot=card]");
      if (card && card !== el) { card.style.removeProperty("--igloo-rx"); card.style.removeProperty("--igloo-ry"); card.classList.remove("igloo-tilt"); }
      card = el && !el.closest(".ninja-editor-workspace,.d7-globe-frame,[data-modo='3d']") && el.offsetHeight < 520 ? el : null;
      if (!card) return; const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.classList.add("igloo-tilt"); card.style.setProperty("--igloo-rx", `${(0.5 - py) * 4}deg`); card.style.setProperty("--igloo-ry", `${(px - 0.5) * 4}deg`);
      card.style.setProperty("--igloo-gx", `${px * 100}%`); card.style.setProperty("--igloo-gy", `${py * 100}%`);
    };
    if (fine) { addEventListener("pointermove", move, { passive: true }); addEventListener("pointermove", tilt, { passive: true }); id = requestAnimationFrame(loop); }
    addEventListener("scroll", scroll, { passive: true }); scroll();
    return () => { removeEventListener("pointermove", move); removeEventListener("pointermove", tilt); card?.classList.remove("igloo-tilt"); removeEventListener("scroll", scroll); cancelAnimationFrame(id); };
  }, [on]);

  if (!on) return null;
  return <>
    <div ref={wipe} className="igloo-wipe fixed inset-0 pointer-events-none" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <div ref={bar} className="igloo-scrollbar fixed left-0 top-0 h-px w-full pointer-events-none" aria-hidden="true" />
    <div ref={ring} className="igloo-reticle fixed left-0 top-0 pointer-events-none" aria-hidden="true"><span /></div>
  </>;
}
