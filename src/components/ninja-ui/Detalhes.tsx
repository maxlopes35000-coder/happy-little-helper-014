import { useState, type ReactNode } from "react";
import { ChevronDown, Copy, Check } from "lucide-react";

/** D3 · bloco recolhido com botão visível e opção de copiar. */
export function Detalhes({ titulo, children, copiar }: { titulo: string; children: ReactNode; copiar?: string }) {
  const [copiado, setCopiado] = useState(false);
  return <details className="group rounded-lg border border-slate-600/70 p-3">
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
      {titulo}<ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
    </summary>
    <div className="mt-2 space-y-2">{children}
      {copiar && <button type="button" className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2 text-xs" onClick={() => { void navigator.clipboard?.writeText(copiar); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }}>{copiado ? <Check className="size-3" /> : <Copy className="size-3" />}{copiado ? "Copiado" : "Copiar"}</button>}
    </div>
  </details>;
}
