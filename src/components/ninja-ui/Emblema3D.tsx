import { emblemaDe } from "@/cenas/emblemas";
import type { Secao } from "@/lib/design/secoes";

/** D5 · emblema 3D leve (CSS preserve-3d, sem WebGL) na cor da seção. Parado com movimento reduzido. */
export function Emblema3D({ secao }: { secao: Secao }) {
  const forma = emblemaDe(secao);
  if (!forma) return null;
  return <span aria-hidden className="ninja-emblema" data-forma={forma}>
    <span className="f f1" /><span className="f f2" /><span className="f f3" />
  </span>;
}
