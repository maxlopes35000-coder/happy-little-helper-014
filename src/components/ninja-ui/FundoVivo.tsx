import { useQualidade } from "@/lib/design/hooks";
/** D3 · fundo com brilho da cor da seção. Só CSS (leve); estático com movimento reduzido. */
export function FundoVivo() {
  const q = useQualidade();
  return <div aria-hidden data-qualidade={q} className="ninja-fundo-vivo pointer-events-none" />;
}
