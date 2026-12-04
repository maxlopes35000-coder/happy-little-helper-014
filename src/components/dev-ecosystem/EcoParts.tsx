import type { ReactNode } from "react";
import { ECO_STATUS_LABEL, type EcoStatus } from "@/services/developer-ecosystem";
import { ECO_LED, ECO_TONE } from "./eco-tones";

export function EcoBadge({ status, short = false, label }: { status: EcoStatus; short?: boolean; label?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${ECO_TONE[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ECO_LED[status]} motion-safe:animate-pulse`} />
      {label ?? (short ? ECO_STATUS_LABEL[status].split(" · ")[0] : ECO_STATUS_LABEL[status])}
    </span>
  );
}

export function EcoPanel({ title, icon, children, action }: { title: string; icon: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-(--section-color) to-transparent opacity-70" />
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold tracking-[.14em] text-slate-200 uppercase">
          <span className="shrink-0 text-(--section-color)">{icon}</span><span className="truncate">{title}</span>
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
