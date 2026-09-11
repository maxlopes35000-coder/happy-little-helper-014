import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bot,
  CircleDollarSign,
  Database,
  LayoutDashboard,
  Menu,
  Radar,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";

const items = [
  ["/core", "NINJA Core", ShieldCheck],
  ["/", "Command Center", LayoutDashboard],
  ["/track", "NINJA Track", Activity],
  ["/campaigns", "Campaigns", Target],
  ["/commerce", "Commerce", CircleDollarSign],
  ["/crm", "CRM & Funnels", Users],
  ["/intelligence", "Intelligence", Bot],
  ["/radar", "Market Radar", Radar],
  ["/data", "Data & API", Database],
] as const;

const mobileItems = [
  ["/", "Home", LayoutDashboard],
  ["/track", "Track", Activity],
  ["/radar", "Radar", Radar],
  ["/intelligence", "AI", Bot],
  ["/core", "Menu", Menu],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="min-h-screen overflow-hidden bg-[#07080b] pb-20 text-slate-100 lg:pb-0">
      <div className="pointer-events-none fixed inset-0 opacity-70 [background:radial-gradient(circle_at_70%_20%,rgba(239,68,68,.13),transparent_28%),radial-gradient(circle_at_20%_80%,rgba(127,29,29,.12),transparent_24%),linear-gradient(rgba(255,255,255,.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.018)_1px,transparent_1px)] [background-size:auto,auto,42px_42px,42px_42px]" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-black/45 p-5 backdrop-blur-xl lg:block">
          <div className="border-b border-white/8 px-2 pb-5 pt-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full border border-red-400/60 bg-red-500/10 font-black text-red-300 shadow-[0_0_30px_rgba(239,68,68,.25)]">
                N
              </div>
              <div>
                <b className="tracking-[.12em]">NINJA PROMAX</b>
                <p className="mt-1 text-[9px] tracking-[.28em] text-red-300">
                  DIGITAL BUSINESS OS
                </p>
              </div>
            </div>
          </div>

          <nav className="mt-6 space-y-1">
            {items.map(([to, label, Icon]) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-3 text-sm transition ${
                    active
                      ? "border-red-400/30 bg-red-500/10 text-white shadow-[inset_3px_0_0_rgba(239,68,68,.9)]"
                      : "border-transparent text-slate-400 hover:border-white/8 hover:bg-white/[.035] hover:text-white"
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-10 rounded-xl border border-red-400/15 bg-gradient-to-br from-red-500/[.08] to-transparent p-4 text-xs text-slate-400">
            <ShieldCheck size={18} className="text-red-300" />
            <p className="mt-3 font-medium text-slate-200">NINJA CORE</p>
            <p className="mt-1 leading-5">
              Foundation active. Real providers remain isolated until configured.
            </p>
            <p className="mt-3 text-emerald-300">● Architecture ready</p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">{children}</section>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-red-400/15 bg-[#09090c]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map(([to, label, Icon]) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] transition ${
                  active
                    ? "bg-red-500/15 text-red-200"
                    : "text-slate-500 hover:bg-white/[.04] hover:text-slate-200"
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
