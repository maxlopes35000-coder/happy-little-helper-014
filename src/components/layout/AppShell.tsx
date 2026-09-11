import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bot,
  Database,
  Funnel,
  LayoutDashboard,
  LogOut,
  Radar,
  ShieldCheck,
  ShoppingCart,
  Users,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const items = [
  ["/dashboard", "Command Center", LayoutDashboard],
  ["/track", "NINJA Track", Activity],
  ["/data", "NINJA Data", Database],
  ["/campaigns", "Campanhas", Funnel],
  ["/commerce", "Commerce", ShoppingCart],
  ["/crm", "CRM", Users],
  ["/intelligence", "Intelligence", Bot],
  ["/radar", "Market Radar", Radar],
  ["/automation", "Automação", Zap],
  ["/reports", "Relatórios", AlertTriangle],
  ["/integrations", "Integrações", Zap],
  ["/core", "NINJA Core", ShieldCheck],
] as const;

const mobileItems = [
  ["/dashboard", "Home", LayoutDashboard],
  ["/campaigns", "Campanhas", Funnel],
  ["/data", "Dados", Database],
  ["/intelligence", "IA", Bot],
  ["/core", "Core", ShieldCheck],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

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
                <p className="mt-1 text-[9px] tracking-[.28em] text-red-300">DIGITAL BUSINESS OS</p>
              </div>
            </div>
          </div>

          <nav className="mt-6 space-y-1">
            {items.map(([to, label, Icon]) => (
              <Link
                key={to}
                to={to}
                activeProps={{ className: "border-red-400/30 bg-red-500/[.07] text-white" }}
                className="flex items-center gap-3 rounded-lg border border-transparent px-3 py-3 text-sm text-slate-400 transition hover:border-red-400/20 hover:bg-red-500/[.05] hover:text-white"
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
          </nav>

          <button
            onClick={signOut}
            className="mt-8 flex w-full items-center gap-3 rounded-lg border border-white/10 px-3 py-3 text-sm text-slate-400 transition hover:border-red-400/30 hover:text-white"
          >
            <LogOut size={17} />
            Sair da conta
          </button>
        </aside>

        <section className="min-w-0 flex-1">{children}</section>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-red-400/15 bg-[#09090c]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map(([to, label, Icon]) => (
            <Link
              key={to}
              to={to}
              activeProps={{ className: "text-red-200" }}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-slate-500 transition hover:bg-red-500/[.08] hover:text-red-200"
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
