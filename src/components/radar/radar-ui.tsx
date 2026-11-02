import type { ReactNode } from "react";

/** Small Radar-only building blocks (black + silver identity, diagonal cuts). */
export const inputCls = "w-full border border-radar-line bg-radar-bg px-2 py-1.5 text-xs text-radar-silver-bright placeholder:text-radar-muted focus:border-radar-silver/50 focus:outline-none";
export const btnCls = "radar-cut-sm inline-flex items-center justify-center gap-1.5 border border-radar-silver/40 px-2.5 py-1.5 text-[11px] text-radar-silver-bright hover:bg-radar-silver/10 disabled:cursor-not-allowed disabled:opacity-50";
export const ghostBtnCls = "radar-cut-sm inline-flex items-center justify-center gap-1.5 border border-radar-line px-2.5 py-1.5 text-[11px] text-radar-silver hover:border-radar-silver/40 disabled:cursor-not-allowed disabled:opacity-50";

export function Panel({ title, kicker, children, actions }: { title: string; kicker?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="radar-cut border border-radar-line bg-radar-surface p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          {kicker ? <p className="font-mono text-[10px] tracking-[.18em] text-radar-muted">{kicker}</p> : null}
          <h3 className="text-sm font-medium text-radar-silver-bright">{title}</h3>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function FieldLabel({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return (
    <label className="block text-[11px]">
      <span className="mb-1 block text-radar-muted">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[10px] text-radar-muted">{hint}</span> : null}
    </label>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-radar-line p-5 text-xs text-radar-silver" role="status">
      <p className="font-medium text-radar-silver-bright">{title}</p>
      {children ? <div className="mt-1 text-radar-muted">{children}</div> : null}
    </div>
  );
}

export function formatMoney(cents: number, currency: string) {
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100); }
  catch { return `${currency} ${(cents / 100).toFixed(2)}`; }
}

export function agoLabel(iso: string | null | undefined, now = new Date()) {
  if (!iso) return "—";
  const min = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${Math.round(min)} min`;
  if (min < 1440) return `há ${Math.round(min / 60)} h`;
  return `há ${Math.round(min / 1440)} dia(s)`;
}

export const CURRENCIES = ["BRL", "USD", "EUR", "GBP", "MXN", "ARS", "COP", "CLP", "PEN"] as const;

/** Tenant columns (workspace_id, project_id of child rows) are overwritten by BEFORE triggers; the client never chooses them. */
export const FILLED_BY_DATABASE = "00000000-0000-0000-0000-000000000000";
