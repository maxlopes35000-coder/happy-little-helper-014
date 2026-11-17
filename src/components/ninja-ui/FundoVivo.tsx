import { useQualidade } from "@/lib/design/hooks";
/** D3 · fundo com brilho da cor da seção. Só CSS (leve); estático com movimento reduzido. */
export function FundoVivo() {
  const q = useQualidade();
  return <>
    <div aria-hidden data-qualidade={q} className="ninja-fundo-vivo pointer-events-none" />
    <div aria-hidden data-qualidade={q} className="ninja-ambiente ninja-galaxia-global fixed inset-0 pointer-events-none">
      <span className="estrelas e1" /><span className="estrelas e2" /><span className="estrelas e3" />
      <span className="galaxia" /><span className="nebulosa" />
      <span className="cadente c1" /><span className="cadente c2" />
    </div>
  </>;
}
