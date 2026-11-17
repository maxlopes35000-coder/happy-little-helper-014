import { useQualidade } from "@/lib/design/hooks";
/** D3 · fundo com brilho da cor da seção. Só CSS (leve); estático com movimento reduzido. */
/** `galaxia` só no AppShell: telas que repetem FundoVivo dentro do conteúdo não duplicam estrelas por cima do texto. */
export function FundoVivo({ galaxia = false }: { galaxia?: boolean } = {}) {
  const q = useQualidade();
  return <>
    <div aria-hidden data-qualidade={q} className="ninja-fundo-vivo pointer-events-none" />
    {galaxia && <div aria-hidden data-qualidade={q} className="ninja-ambiente ninja-galaxia-global fixed inset-0 pointer-events-none">
      <span className="estrelas e1" /><span className="estrelas e2" /><span className="estrelas e3" /><span className="estrelas e4" /><span className="aurora" />
      <span className="galaxia" /><span className="nebulosa" />
      <span className="cadente c1" /><span className="cadente c2" />
    </div>}
  </>;
}
