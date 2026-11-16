import { useEffect, useRef, useState } from "react";
import { useMovimentoReduzido } from "@/lib/design/hooks";

/** D3 · número que gira até o valor REAL. Sem valor: "—". */
export function Numero({ valor, formatar = (n) => Math.round(n).toLocaleString("pt-BR"), duracao = 700 }: { valor: number | null | undefined; formatar?: (n: number) => string; duracao?: number }) {
  const reduzido = useMovimentoReduzido();
  const [mostrado, setMostrado] = useState<number | null>(null);
  const de = useRef(0);
  useEffect(() => {
    if (valor == null) return;
    if (reduzido) { setMostrado(valor); de.current = valor; return; }
    const ini = de.current, t0 = performance.now(); let raf = 0;
    const passo = (t: number) => { const k = Math.min(1, (t - t0) / duracao); setMostrado(ini + (valor - ini) * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(passo); else de.current = valor; };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor, reduzido, duracao]);
  if (valor == null) return <span aria-label="sem dado">—</span>;
  return <span className="tabular-nums" aria-label={formatar(valor)}>{formatar(mostrado ?? valor)}</span>;
}
