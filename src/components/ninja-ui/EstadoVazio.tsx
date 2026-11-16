import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** D3 · estado vazio com ícone, frase curta e convite (ação sempre visível). */
export function EstadoVazio({ icone: Icone, titulo, texto, acao }: { icone: LucideIcon; titulo: string; texto?: string; acao?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-600/70 px-6 py-10 text-center">
    <span className="grid size-14 place-items-center rounded-full bg-[var(--acc-suave)] text-[var(--acc)] shadow-[0_0_24px_-8px_var(--acc-brilho)]"><Icone className="size-7" aria-hidden /></span>
    <p className="text-base font-semibold text-slate-100">{titulo}</p>
    {texto && <p className="max-w-sm text-sm text-slate-300">{texto}</p>}
    {acao}
  </div>;
}
