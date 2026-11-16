import type { ReactNode } from "react";
import { LogoGiratoria } from "./LogoGiratoria";
/** D3 · topo da tela: logo, título e linha fina na cor da seção. */
export function TopoVivo({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: string; acoes?: ReactNode }) {
  return <header className="relative mb-6 flex flex-wrap items-center gap-3 pb-3">
    <LogoGiratoria />
    <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold text-slate-50">{titulo}</h1>{subtitulo && <p className="text-sm text-slate-300">{subtitulo}</p>}</div>
    {acoes}
    <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[var(--acc)] via-[var(--acc-brilho)] to-transparent" />
  </header>;
}
