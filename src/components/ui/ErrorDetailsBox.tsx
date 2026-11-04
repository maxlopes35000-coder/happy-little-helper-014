import { useState } from "react";
import { AlertTriangle, Copy } from "lucide-react";
import { describeError, formatErrorReport, stripSecrets, type ErrorInput } from "@/services/error-details";

/**
 * The single error box used across the platform instead of a bare "tente novamente":
 * what happened, likely cause, next step, technical code and "Copiar detalhes do erro" (secrets removed).
 */
export function ErrorDetailsBox({ input, onRetry, compact = false }: { input: ErrorInput; onRetry?: () => void; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const details = describeError(input);
  const raw = input.error instanceof Error ? input.error.message : typeof input.error === "string" ? input.error : undefined;

  const copy = () => {
    const screen = typeof window !== "undefined" ? window.location.pathname : "";
    const text = formatErrorReport(details, { screen, at: new Date().toISOString(), raw: raw ? stripSecrets(raw) : undefined });
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div role="alert" className={"rounded-xl border border-amber-400/20 bg-amber-500/[.04] " + (compact ? "p-3" : "p-5")}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-200">{details.what}</p>
          <dl className="mt-2 space-y-1 text-xs leading-5">
            <div><dt className="inline text-slate-500">Causa provável: </dt><dd className="inline text-slate-300">{details.cause}</dd></div>
            <div><dt className="inline text-slate-500">Próximo passo: </dt><dd className="inline text-slate-300">{details.next}</dd></div>
            <div><dt className="inline text-slate-500">Código: </dt><dd className="inline font-mono text-amber-100">{details.code}</dd></div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-amber-300/20 px-3 text-xs text-amber-200 transition hover:border-amber-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />{copied ? "Copiado" : "Copiar detalhes do erro"}
            </button>
            {onRetry ? <button type="button" onClick={onRetry} className="min-h-10 rounded-md border border-white/10 px-3 text-xs text-slate-300 transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">Repetir</button> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
