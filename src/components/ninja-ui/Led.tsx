import { useState } from "react";
import { Check, AlertTriangle, X, Hourglass, Minus, Loader2 } from "lucide-react";
import type { EstadoLed } from "@/lib/design/erros-humanos";
import { GavetaProblema } from "./GavetaProblema";

const ICONE = { ok: Check, aviso: AlertTriangle, erro: X, espera: Hourglass, desligado: Minus, carregando: Loader2 } as const;

/** D3 · LED de status: anel + ícone + texto. Nunca só cor. Aviso/erro/espera abrem a gaveta. */
export function Led({ id, estado, rotulo, detalhe, codigo, tecnico }: { id: string; estado: EstadoLed; rotulo: string; detalhe?: string | undefined; codigo?: string | undefined; tecnico?: string | undefined }) {
  const [aberta, setAberta] = useState(false);
  const Icone = ICONE[estado];
  const clicavel = estado === "aviso" || estado === "erro" || estado === "espera";
  const corpo = <>
    <span className="ninja-led-anel" aria-hidden><Icone className={`size-3 ${estado === "carregando" ? "animate-spin" : ""}`} /></span>
    <span className="font-medium">{rotulo}</span>
    {detalhe && <span className="text-slate-300">· {detalhe}</span>}
  </>;
  return <>
    {clicavel
      ? <button type="button" data-led-id={id} data-estado={estado} className="ninja-led min-h-11" onClick={() => setAberta(true)} aria-label={`${rotulo}: ${estado}. Abrir o que fazer`}>{corpo}</button>
      : <span data-led-id={id} data-estado={estado} className="ninja-led" role="status">{corpo}</span>}
    {clicavel && <GavetaProblema aberta={aberta} onFechar={() => setAberta(false)} rotulo={rotulo} codigo={codigo} tecnico={tecnico} />}
  </>;
}
