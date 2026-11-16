import { useEffect, useState, type RefObject } from "react";
import { clamp01 } from "./progresso";

/** D5 · progresso 0..1 de um bloco conforme a rolagem nativa (sem sequestrar a página). */
export function useRolagem(ref: RefObject<HTMLElement | null>): number {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const ler = () => { raf = 0; const el = ref.current; if (!el) return; const r = el.getBoundingClientRect(); const total = r.height - innerHeight; setP(total > 0 ? clamp01(-r.top / total) : 0); };
    const agendar = () => { if (!raf) raf = requestAnimationFrame(ler); };
    addEventListener("scroll", agendar, { passive: true, capture: true }); addEventListener("resize", agendar); ler();
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", agendar, { capture: true }); removeEventListener("resize", agendar); };
  }, [ref]);
  return p;
}
