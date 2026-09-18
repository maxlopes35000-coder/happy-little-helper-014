import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Bot,
  ChevronDown,
  Database,
  FileBarChart,
  Film,
  Funnel,
  Globe2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Package,
  Radar,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
  Megaphone,
} from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type NavItem = [string, string, typeof LayoutDashboard];
type NavSection = { label: string; items: readonly NavItem[] };

const sections: readonly NavSection[] = [
  {
    label: "COMMAND CENTER",
    items: [
      ["/dashboard", "Command Center", LayoutDashboard],
    ],
  },
  {
    label: "VENDAS / FINANCEIRO",
    items: [
      ["/checkout", "NINJA PAY / Checkout", ShoppingCart],
      ["/commerce", "Commerce / Produtos", Package],
      ["/campaigns", "Ads Integration", Megaphone],
      ["/crm", "CRM / Clientes", Users],
      ["/profit", "NINJA Profit", BarChart3],
      ["/reports", "Relatórios", FileBarChart],
    ],
  },
  {
    label: "INTELIGÊNCIA DE MERCADO",
    items: [
      ["/radar", "Global Globe / Market Radar", Globe2],
      ["/demand-finder", "NINJA Demand Finder", Radar],
      ["/intelligence", "NINJA AI Strategist", Bot],
      ["/api-console", "NINJA API V1", Network],
    ],
  },
  {
    label: "CRIAÇÃO",
    items: [
      ["/creator", "NINJA Creator Studio", Film],
      ["/creative-library", "Creative / Ad Library", Sparkles],
    ],
  },
  {
    label: "DISTRIBUIÇÃO / TRÁFEGO",
    items: [
      ["/track", "NINJA Track", Activity],
      ["/automation", "Distribution / Automação", Zap],
      ["/media-amplifier", "NINJA Media Amplifier", Target],
      ["/seo-auto", "NINJA SEO Auto", Search],
    ],
  },
  {
    label: "DADOS / PLATAFORMA",
    items: [
      ["/data", "NINJA Data", Database],
      ["/integrations", "Integrações / OAuth", SlidersHorizontal],
      ["/plugins", "Plugins / Connectors", KeyRound],
      ["/core", "NINJA Core / RBAC", ShieldCheck],
      ["/settings", "Conta / Organização", Settings],
    ],
  },
] as const;

const mobileItems: readonly NavItem[] = [
  ["/dashboard", "Home", LayoutDashboard],
  ["/campaigns", "Ads", Megaphone],
  ["/radar", "Radar", Radar],
  ["/creator", "Studio", Film],
  ["/core", "Core", ShieldCheck],
];

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const [to, label, Icon] = item;
  return (
    <Link
      to={to}
      onClick={onNavigate}
      activeProps={{ className: "border-cyan-300/25 bg-gradient-to-r from-cyan-400/[.10] via-red-500/[.05] to-transparent text-white shadow-[inset_2px_0_0_#00F0FF,0_0_24px_rgba(0,240,255,.05)]" }}
      className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-[12px] text-slate-400 transition hover:border-cyan-300/15 hover:bg-white/[.025] hover:text-white"
    >
      <Icon size={16} className="shrink-0 text-slate-500 transition group-hover:text-cyan-200" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <nav className="space-y-5">
      {sections.map((section) => {
        const collapsed = open[section.label] === false;
        return (
          <div key={section.label}>
            <button
              type="button"
              onClick={() => setOpen((current) => ({ ...current, [section.label]: !collapsed }))}
              className="mb-1 flex w-full items-center justify-between px-3 text-[9px] font-semibold tracking-[.22em] text-slate-600 hover:text-cyan-300"
            >
              <span>{section.label}</span>
              <ChevronDown size={13} className={collapsed ? "-rotate-90" : ""} />
            </button>
            {!collapsed ? (
              <div className="space-y-1">
                {section.items.map((item) => <NavLink key={item[0]} item={item} onNavigate={onNavigate} />)}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="min-h-screen overflow-hidden bg-[#05060A] pb-20 text-slate-100 lg:pb-0">
      <div className="pointer-events-none fixed inset-0 opacity-70 [background:radial-gradient(circle_at_70%_20%,rgba(0,240,255,.07),transparent_25%),radial-gradient(circle_at_20%_80%,rgba(255,0,85,.07),transparent_24%),linear-gradient(rgba(255,255,255,.014)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.014)_1px,transparent_1px)] [background-size:auto,auto,42px_42px,42px_42px]" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-[292px] shrink-0 border-r border-white/10 bg-[#08090e]/90 p-5 backdrop-blur-xl lg:block">
          <div className="border-b border-white/8 px-2 pb-5 pt-3">
            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-cyan-300/45 bg-gradient-to-br from-cyan-400/15 to-red-500/10 font-black text-cyan-100 shadow-[0_0_34px_rgba(0,240,255,.16)]">
                <span className="text-lg">N</span>
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#39FF14] shadow-[0_0_12px_#39FF14]" />
              </div>
              <div className="min-w-0">
                <b className="block truncate tracking-[.13em]">NINJA PROMAX</b>
                <p className="mt-1 font-mono text-[9px] tracking-[.26em] text-cyan-300/70">COMMAND CENTER OS</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg border border-cyan-300/10 bg-cyan-300/[.03] px-3 py-2">
              <span className="flex items-center gap-2 font-mono text-[9px] tracking-[.18em] text-cyan-200/80"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39FF14]" />SYSTEM ONLINE</span>
              <span className="font-mono text-[9px] text-slate-600">PROMAX/OS</span>
            </div>
          </div>

          <div className="mt-6 max-h-[calc(100vh-190px)] overflow-y-auto pr-1">
            <Navigation />
          </div>

          <button
            onClick={signOut}
            className="mt-5 flex w-full items-center gap-3 rounded-lg border border-white/10 px-3 py-3 text-sm text-slate-400 transition hover:border-[#FF0055]/30 hover:bg-[#FF0055]/[.04] hover:text-white"
          >
            <LogOut size={17} />
            Sair da conta
          </button>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/8 bg-[#08090e]/80 px-4 backdrop-blur-xl lg:hidden">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Abrir menu principal" className="rounded-lg border border-cyan-300/15 bg-cyan-300/[.04] p-2 text-cyan-200">
              <Menu size={19} />
            </button>
            <div className="font-mono text-[10px] tracking-[.22em] text-cyan-200">NINJA PROMAX // COMMAND CENTER</div>
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]" />
          </header>
          {children}
        </section>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button type="button" aria-label="Fechar menu" onClick={closeMobile} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
          <aside className="relative h-full w-[min(88vw,360px)] overflow-y-auto border-r border-cyan-300/15 bg-[#07080d] p-5 shadow-[20px_0_80px_rgba(0,0,0,.65)]">
            <div className="mb-6 flex items-center justify-between border-b border-white/8 pb-5">
              <div>
                <p className="font-semibold tracking-[.12em]">NINJA PROMAX</p>
                <p className="mt-1 font-mono text-[9px] tracking-[.2em] text-cyan-300">ALL SYSTEM MODULES</p>
              </div>
              <button type="button" onClick={closeMobile} className="rounded-lg border border-white/10 p-2 text-slate-400"><X size={18} /></button>
            </div>
            <Navigation onNavigate={closeMobile} />
            <button onClick={signOut} className="mt-7 flex w-full items-center gap-3 rounded-lg border border-[#FF0055]/20 px-3 py-3 text-sm text-slate-300">
              <LogOut size={17} /> Sair da conta
            </button>
          </aside>
        </div>
      ) : null}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-cyan-300/10 bg-[#09090c]/96 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_40px_rgba(0,0,0,.3)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map((item) => (
            <NavLink key={item[0]} item={item} />
          ))}
        </div>
      </nav>
    </div>
  );
}
