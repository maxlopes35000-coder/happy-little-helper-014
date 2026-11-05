import type { ReactNode } from "react";

export const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
export const btn = "inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 hover:border-red-400/40 disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = "inline-flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-600/20 px-3 py-2 text-sm font-semibold text-white hover:bg-red-600/30 disabled:cursor-not-allowed disabled:opacity-50";

export function Panel({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return (
    <label className="block text-xs text-slate-400">
      {label}
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-slate-500">{hint}</span> : null}
    </label>
  );
}

const KIND_TONE: Record<string, string> = {
  observado: "border-emerald-400/30 text-emerald-300",
  estimativa: "border-sky-400/30 text-sky-300",
  estimado: "border-sky-400/30 text-sky-300",
  hipotese: "border-amber-400/30 text-amber-300",
  indisponivel: "border-white/10 text-slate-500",
};
const KIND_LABEL: Record<string, string> = { observado: "OBSERVADO", estimativa: "ESTIMATIVA", estimado: "ESTIMADO", hipotese: "HIPÓTESE", indisponivel: "SEM DADO" };
export function KindTag({ kind }: { kind: string }) {
  return <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider ${KIND_TONE[kind] ?? "border-white/10 text-slate-400"}`}>{KIND_LABEL[kind] ?? kind.toUpperCase()}</span>;
}

export function Ok({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <li className={`flex gap-2 text-sm ${ok ? "text-slate-300" : "text-orange-200"}`}><span className={ok ? "text-emerald-400" : "text-orange-400"}>{ok ? "✓" : "✗"}</span><span>{children}</span></li>;
}

export const money = (cents: number | null | undefined, cur: string | null | undefined) => (cents == null || !cur ? "—" : `${cur} ${(cents / 100).toFixed(2).replace(".", ",")}`);
export const toCents = (v: string): number | null => { const n = Number(v.replace(",", ".")); return v.trim() === "" || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100); };
export const toNum = (v: string): number | null => { const n = Number(v.replace(",", ".")); return v.trim() === "" || !Number.isFinite(n) ? null : n; };
export const fromCents = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
