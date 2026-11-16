/** D5 · versão CSS da moldura (sem 3D): anéis, brilho e núcleo na cor da seção. */
export function FallbackCss({ abertura = 0 }: { abertura?: number }) {
  return <div aria-hidden className="ninja-fallback-nucleo" style={{ ["--ab" as string]: abertura }}>
    <span className="anel a1" /><span className="anel a2" /><span className="anel a3" /><span className="miolo" />
  </div>;
}
