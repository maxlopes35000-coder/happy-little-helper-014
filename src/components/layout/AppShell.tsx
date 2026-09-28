import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  CircleDollarSign,
  Zap,
  Search,
  Megaphone,
  Globe,
  Menu,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProjectId, useCurrentProject, useProjects } from "@/lib/ninja-data";
import { ptBR } from "@/i18n/pt-BR";

const sections = [
  { title: "VENDAS / FINANCEIRO", items: [
    ["/dashboard", ptBR.app.commandCenter, LayoutDashboard],
    ["/commerce", ptBR.app.commerce, ShoppingCart],
    ["/checkout", ptBR.app.checkout, ShoppingCart],
    ["/crm", "CRM", Users],
    ["/finance", "NINJA Profit", CircleDollarSign],
    ["/reports", "Relatórios", AlertTriangle],
  ] },
  { title: "INTELIGÊNCIA DE MERCADO", items: [
    ["/intelligence", "Inteligência / NINJA AI", Bot],
    ["/radar", "Globo Global / Radar de Mercado", Radar],
    ["/offer-mining", "Radar de Ofertas", Globe],
    ["/demand-finder", "NINJA Demand Finder", Globe],
  ] },
  { title: "CRIAÇÃO", items: [
    ["/creator", "NINJA Creator Studio", Zap],
    ["/ad-library", "Biblioteca de Criativos", Search],
    ["/seo-auto", "NINJA SEO Auto", Search],
  ] },
  { title: "DISTRIBUIÇÃO / TRÁFEGO", items: [
    ["/track", "NINJA Track", Activity],
    ["/data", "NINJA Data", Database],
    ["/campaigns", "Anúncios / Campanhas", Funnel],
    ["/automation", "Distribuição / Automação", Zap],
    ["/media-amplifier", "NINJA Media Amplifier", Megaphone],
  ] },
  { title: "CONFIGURAÇÕES / INTEGRAÇÕES", items: [
    ["/integrations", "Plugins / Integrações", Zap],
    ["/core", "Conta / Organização / Permissões", ShieldCheck],
  ] },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentProject = useCurrentProject();
  const projects = useProjects();

  useEffect(() => {
    const handleAction = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest("button, a, [role='button']") as HTMLElement | null;
      if (!action) return;
      action.classList.remove("ninja-action-hit");
      void action.offsetWidth;
      action.classList.add("ninja-action-hit");
    };
    document.addEventListener("click", handleAction, { passive: true });
    return () => document.removeEventListener("click", handleAction);
  }, []);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#050508] pb-20 text-slate-100 lg:pb-0 ninja-app-shell">
      <div className="ninja-smoke ninja-smoke-a" aria-hidden="true" />
      <div className="ninja-smoke ninja-smoke-b" aria-hidden="true" />
      <div className="ninja-laser-sweep" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 opacity-70 [background:radial-gradient(circle_at_70%_20%,rgba(230,57,70,.12),transparent_28%),radial-gradient(circle_at_20%_80%,rgba(255,0,51,.055),transparent_24%),linear-gradient(rgba(255,255,255,.016)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.016)_1px,transparent_1px)] [background-size:auto,auto,42px_42px,42px_42px]" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-red-400/15 bg-[#08090e]/92 p-5 backdrop-blur-xl lg:block">
          <div className="border-b border-white/8 px-2 pb-5 pt-3">
            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-red-400/55 bg-gradient-to-br from-red-500/20 to-red-950/10 font-black text-red-200 shadow-[0_0_34px_rgba(230,57,70,.22)]">
                <span className="text-lg">N</span>
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_12px_#FF0033]" />
              </div>
              <div className="min-w-0">
                <b className="block truncate tracking-[.13em]">NINJA PROMAX</b>
                <p className="mt-1 font-mono text-[9px] tracking-[.26em] text-red-300">{ptBR.app.digitalBusinessOs}</p>
              </div>
            </div>
            <div className="mt-4 rounded-lg border border-red-400/10 bg-red-500/[.025] p-2">
              <label className="mb-1 block px-1 font-mono text-[8px] tracking-[.16em] text-slate-600">PROJETO ATIVO</label>
              <select
                aria-label="Projeto ativo"
                value={currentProject.data?.projectId ?? ""}
                onChange={(event) => {
                  if (!event.target.value) return;
                  setActiveProjectId(event.target.value);
                  void queryClient.invalidateQueries({ queryKey: ["current-project"] });
                }}
                disabled={projects.isLoading || (projects.data?.length ?? 0) === 0}
                className="w-full rounded-md border border-red-400/10 bg-black/30 px-2 py-1.5 text-[11px] text-slate-200 outline-none focus:border-red-400/30"
              >
                {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-red-400/10 bg-red-500/[.025] px-3 py-2">
              <span className="flex items-center gap-2 font-mono text-[9px] tracking-[.18em] text-red-200/80"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />{ptBR.app.sistemaOnline}</span>
              <span className="font-mono text-[9px] text-slate-600">PROMAX/OS</span>
            </div>
          </div>

          <nav className="mt-6 space-y-5">
            {sections.map((section) => (
              <section key={section.title}>
                <p className="mb-2 px-3 font-mono text-[9px] tracking-[.18em] text-slate-600">{section.title}</p>
                <div className="space-y-1">
                  {section.items.map(([to, label, Icon]) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setMobileMenuOpen(false)}
                      activeProps={{ className: "border-red-400/30 bg-gradient-to-r from-red-500/[.12] to-red-400/[.025] text-white shadow-[inset_2px_0_0_rgba(230,57,70,.8)]" }}
                      className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm text-slate-400 transition hover:border-red-400/15 hover:bg-white/[.025] hover:text-white"
                    >
                      <Icon size={16} className="transition group-hover:text-red-200" />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </nav>

          <button
            onClick={signOut}
            className="mt-8 flex w-full items-center gap-3 rounded-lg border border-white/10 px-3 py-3 text-sm text-slate-400 transition hover:border-red-400/40 hover:bg-red-500/[.04] hover:text-white"
          >
            <LogOut size={17} />
            Sair da conta
          </button>
        </aside>

        <section className="min-w-0 flex-1">{children}</section>
      </div>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-[60] bg-[#050508]/90 backdrop-blur-xl lg:hidden">
          <div className="absolute inset-x-0 top-0 max-h-[85vh] overflow-y-auto border-b border-red-400/20 bg-[#08090e]/98 p-5 shadow-[0_20px_80px_rgba(0,0,0,.6)]">
            <div className="mb-5 flex items-center justify-between">
              <div><p className="font-mono text-[9px] tracking-[.2em] text-red-300">PROMAX/OS</p><h2 className="mt-1 font-semibold text-white">{ptBR.app.commandMenu}</h2></div>
              <button type="button" aria-label={ptBR.app.fecharMenu} onClick={() => setMobileMenuOpen(false)} className="grid h-10 w-10 place-items-center rounded-lg border border-red-400/20 text-red-200"><X size={20}/></button>
            </div>
            <div className="space-y-5">
              {sections.map((section) => (
                <section key={section.title}>
                  <p className="mb-2 font-mono text-[9px] tracking-[.18em] text-slate-600">{section.title}</p>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {section.items.map(([to, label, Icon]) => (
                      <Link key={to} to={to} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg border border-white/5 px-3 py-3 text-sm text-slate-300 hover:border-red-400/20 hover:bg-red-500/[.05]">
                        <Icon size={16} className="text-red-300"/><span>{label}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <button type="button" aria-label={ptBR.app.abrirMenu} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)} className="fixed right-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-xl border border-red-400/25 bg-[#09090c]/90 text-red-200 shadow-[0_0_30px_rgba(255,0,51,.12)] backdrop-blur-xl lg:hidden">
        <Menu size={20}/>
      </button>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-red-400/20 bg-[#09090c]/96 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_40px_rgba(0,0,0,.3)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map(([to, label, Icon]) => (
            <Link
              key={to}
              to={to}
              activeProps={{ className: "bg-red-500/[.08] text-red-200" }}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] text-slate-500 transition hover:bg-red-500/[.06] hover:text-red-200"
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
