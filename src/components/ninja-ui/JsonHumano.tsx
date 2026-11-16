import { Fragment } from "react";
import { jsonHumano } from "@/lib/design/json-humano";
import { Detalhes } from "./Detalhes";
/** D3 · mostra dados técnicos como lista legível; o JSON cru fica recolhido. */
export function JsonHumano({ dados }: { dados: unknown }) {
  const linhas = jsonHumano(dados).slice(0, 40);
  return <div className="space-y-2">
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">{linhas.map((l, i) => <Fragment key={i}><dt className="text-slate-300">{l.rotulo}</dt><dd className="break-words text-slate-100">{l.valor}</dd></Fragment>)}</dl>
    <Detalhes titulo="Ver dados técnicos" copiar={JSON.stringify(dados, null, 2)}><pre className="max-h-60 overflow-auto text-xs">{JSON.stringify(dados, null, 2)}</pre></Detalhes>
  </div>;
}
