import { useEffect, useState, type RefObject } from "react";
import { DURACAO_HISTORIA_MS, progressoAutomatico } from "./historia-automatica";

/** Advances the scene, not the document; any intentional navigation returns control to native scrolling. */
export function useHistoriaAutomatica(ref: RefObject<HTMLElement | null>, habilitado: boolean): number | null {
  const [progresso, setProgresso] = useState<number | null>(habilitado ? 0 : null);
  useEffect(() => {
    if (!habilitado) { setProgresso(null); return; }
    let raf = 0, anterior = performance.now(), decorrido = 0, encerrado = false;
    setProgresso(0);
    const parar = () => { encerrado = true; cancelAnimationFrame(raf); setProgresso(null); };
    const tecla = (e: KeyboardEvent) => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)) parar(); };
    const quadro = (agora: number) => {
      if (encerrado) return;
      const rect = ref.current?.getBoundingClientRect();
      if (!document.hidden && rect && rect.top < innerHeight && rect.bottom > 0) decorrido += agora - anterior;
      anterior = agora;
      setProgresso(progressoAutomatico(decorrido));
      if (decorrido < DURACAO_HISTORIA_MS) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    const visibilidade = () => { anterior = performance.now(); };
    document.addEventListener("visibilitychange", visibilidade);
    addEventListener("wheel", parar, { passive: true });
    addEventListener("touchmove", parar, { passive: true });
    addEventListener("keydown", tecla);
    return () => { encerrado = true; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", visibilidade); removeEventListener("wheel", parar); removeEventListener("touchmove", parar); removeEventListener("keydown", tecla); };
  }, [ref, habilitado]);
  return progresso;
}