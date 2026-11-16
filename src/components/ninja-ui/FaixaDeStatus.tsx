import type { EstadoLed } from "@/lib/design/erros-humanos";
import { Led } from "./Led";
/** D3 · faixa com vários LEDs lado a lado (quebra linha no celular). */
export function FaixaDeStatus({ itens }: { itens: Array<{ id: string; estado: EstadoLed; rotulo: string; detalhe?: string | undefined; codigo?: string | undefined }> }) {
  return <div className="flex flex-wrap gap-2" aria-label="Status">{itens.map((i) => <Led key={i.id} {...i} />)}</div>;
}
