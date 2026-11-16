import { SeloDado, type Selo as TipoSelo } from "@/components/comando/PainelComando";
/** D3 · selo de origem do dado (reaproveita o da D2). */
export function Selo({ tipo }: { tipo: TipoSelo }) { return <SeloDado selo={tipo} />; }
export type { TipoSelo };
