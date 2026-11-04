import { AlertTriangle, Database, LoaderCircle } from "lucide-react";
import { ErrorDetailsBox } from "./ErrorDetailsBox";

export function UxLoading({ label = "Carregando..." }: { label?: string }) {
  return <div role="status" aria-live="polite" className="grid min-h-28 place-items-center rounded-xl border border-white/8 bg-black/15 p-5">
    <div className="flex items-center gap-3 text-sm text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /><span>{label}</span></div>
  </div>;
}

export function UxEmpty({ title = "Nenhum dado disponível", description = "Ainda não há registros suficientes para exibir este painel." }: { title?: string; description?: string }) {
  return <div role="status" className="grid min-h-28 place-items-center rounded-xl border border-dashed border-white/10 bg-black/15 p-5 text-center">
    <Database className="h-5 w-5 text-slate-600" aria-hidden="true" />
    <p className="mt-2 text-sm font-medium text-slate-300">{title}</p>
    <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>
  </div>;
}

export function UxError({ title = "Não foi possível concluir", description = "O motivo não foi informado. Copie os detalhes e cole no chat para verificar.", onRetry, error, action }: { title?: string; description?: string; onRetry?: () => void; error?: unknown; action?: string }) {
  if (error !== undefined || action) return <ErrorDetailsBox input={{ action: action ?? "concluir esta ação", error }} {...(onRetry ? { onRetry } : {})} />;
  return <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-500/[.04] p-5">
    <div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" /><div>
      <p className="text-sm font-medium text-slate-200">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      {onRetry ? <button type="button" onClick={onRetry} className="mt-3 min-h-10 rounded-md border border-amber-300/20 px-3 text-xs text-amber-200 transition hover:border-amber-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Tentar novamente</button> : null}
    </div></div>
  </div>;
}
