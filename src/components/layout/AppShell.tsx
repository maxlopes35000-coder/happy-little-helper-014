import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity, AlertTriangle, Bot, Database, Funnel, LayoutDashboard, LogOut,
  Radar, ShieldCheck, ShoppingCart, Settings, Zap, Search,
  Megaphone, Globe, Menu, X, Star, Clock3, ChevronRight, LockKeyhole,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProjectId, useCurrentProject, useProjects } from "@/lib/ninja-data";
import { getMessages, useLocaleSettings } from "@/i18n/runtime";
import { navigationRegistry, type ModuleItem } from "@/config/navigation-registry";
import { CommandPalette } from "@/components/ui/CommandPalette";

const iconByGroup: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  "Visão Geral": LayoutDashboard,
  "Ninja AI": Bot,
  "Radar de Mercado": Radar,
  "Biblioteca de Anúncios": Search,
  "Campanhas": Funnel,
  "Criativos e Editor": Zap,
  "Sites e SEO": Globe,
  "Vendas": ShoppingCart,
  "Dados e Métricas": Database,
  "Distribuição e Automação": Megaphone,
  "Integrações": Zap,
  "Segurança e Auditoria": ShieldCheck,
  "Configurações": Settings,
  "Ajuda": AlertTriangle,
};

const mobileItems = [
  ["overview", "Visão geral", LayoutDashboard],
  ["campaigns", "Campanhas", Funnel],
  ["radar", "Radar", Radar],
  ["ai", "IA", Bot],
  ["menu", "Menu", Menu],
] as const;

const FAVORITES_KEY = "ninja:pinned-modules:v1";
const RECENTS_KEY = "ninja:recent-modules:v1";

function readList(key: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeList(key: string, value: string[]) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage may be unavailable */ }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const locale = useLocaleSettings();
  const messages = getMessages(locale.locale);
  const navigationMessages = messages.navigation as Record<string, { label: string; description: string; tabs: Record<string, string> }>;
  const navText = (module: ModuleItem) => navigationMessages[module.id] ?? { label: module.label, description: module.description, tabs: {} };
  const currentProject = useCurrentProject();
  const projects = useProjects();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  const [soonModule, setSoonModule] = useState<ModuleItem | null>(null);

  useEffect(() => {
    setFavorites(readList(FAVORITES_KEY));
    setRecents(readList(RECENTS_KEY));
  }, []);

  const currentModule = useMemo(
    () => navigationRegistry.find((item) =>
      item.to === location.pathname || item.tabs?.some((tab) => tab.to === location.pathname)
    ),
    [location.pathname],
  );

  const currentTab = useMemo(
    () => currentModule?.tabs?.find((tab) => tab.to === location.pathname),
    [currentModule, location.pathname],
  );

  const favoriteModules = favorites
    .map((id) => navigationRegistry.find((item) => item.id === id))
    .filter((item): item is ModuleItem => Boolean(item));

  const recentModules = recents
    .map((id) => navigationRegistry.find((item) => item.id === id))
    .filter((item): item is ModuleItem => Boolean(item));

  const recordRecent = (id: string) => {
    setRecents((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 8);
      writeList(RECENTS_KEY, next);
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [id, ...current].slice(0, 8);
      writeList(FAVORITES_KEY, next);
      return next;
    });
  };

  useEffect(() => {
    if (currentModule) recordRecent(currentModule.id);
  }, [currentModule?.id]);

  const openModule = (module: ModuleItem) => {
    recordRecent(module.id);
    setMobileMenuOpen(false);
    if (module.status === "soon" || !module.to) {
      setSoonModule(module);
      return;
    }
    void navigate({ to: module.to as never });
  };

  const openTab = (module: ModuleItem, to?: string) => {
    recordRecent(module.id);
    setMobileMenuOpen(false);
    if (!to) {
      setSoonModule(module);
      return;
    }
    void navigate({ to: to as never });
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#050508] pb-24 text-slate-100 lg:pb-0 ninja-app-shell">
      <div className="ninja-smoke ninja-smoke-a" aria-hidden="true" />
      <div className="ninja-smoke ninja-smoke-b" aria-hidden="true" />
      <div className="ninja-laser-sweep" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 opacity-70 [background:radial-gradient(circle_at_70%_20%,rgba(230,57,70,.12),transparent_28%),radial-gradient(circle_at_20%_80%,rgba(255,0,51,.055),transparent_24%),linear-gradient(rgba(255,255,255,.016)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.016)_1px,transparent_1px)] [background-size:auto,auto,42px_42px]" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-80 shrink-0 border-r border-red-400/15 bg-[#08090e]/95 p-4 backdrop-blur-xl lg:flex lg:flex-col">
          <div className="border-b border-white/8 px-2 pb-4 pt-3">
            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-red-400/55 bg-gradient-to-br from-red-500/20 to-red-950/10 font-black text-red-200 shadow-[0_0_34px_rgba(230,57,70,.22)]">
                <span className="text-lg">N</span>
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_12px_#FF0033]" />
              </div>
              <div className="min-w-0">
                <b className="block truncate tracking-[.13em]">NINJA PROMAX</b>
                <p className="mt-1 font-mono text-[9px] tracking-[.26em] text-red-300">{messages.app.digitalBusinessOs}</p>
              </div>
            </div>
            <div className="mt-4 rounded-lg border border-red-400/10 bg-red-500/[.025] p-2">
              <label className="mb-1 block px-1 font-mono text-[8px] tracking-[.16em] text-slate-600">{messages.app.projetoAtivo}</label>
              <select
                aria-label={messages.app.projetoAtivo}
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
          </div>

          <div className="mt-4">
            <CommandPalette />
          </div>

          <nav className="mt-5 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1" aria-label={messages.app.navigation}>
            {favoriteModules.length > 0 && (
              <NavGroup title={messages.app.favoritos} icon={Star}>
                {favoriteModules.map((module) => (
                  <ModuleLink key={module.id} module={module} active={currentModule?.id === module.id} favorite onToggleFavorite={() => toggleFavorite(module.id)} onOpen={() => openModule(module)} />
                ))}
              </NavGroup>
            )}

            {recentModules.length > 0 && (
              <NavGroup title={messages.app.recentes} icon={Clock3}>
                {recentModules.slice(0, 5).map((module) => (
                  <ModuleLink key={module.id} module={module} active={currentModule?.id === module.id} onOpen={() => openModule(module)} />
                ))}
              </NavGroup>
            )}

            {navigationRegistry.map((module) => (
              <NavGroup key={module.id} title={navText(module).label} icon={iconByGroup[module.group] ?? Activity} collapsible>
                <ModuleLink
                  module={module}
                  active={currentModule?.id === module.id}
                  favorite={favorites.includes(module.id)}
                  onToggleFavorite={() => toggleFavorite(module.id)}
                  onOpen={() => openModule(module)}
                />
              </NavGroup>
            ))}
          </nav>

          <button onClick={signOut} className="mt-3 flex w-full items-center gap-3 rounded-lg border border-white/10 px-3 py-3 text-sm text-slate-400 transition hover:border-red-400/40 hover:bg-red-500/[.04] hover:text-white">
            <LogOut size={17} />{messages.app.sair}
          </button>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-red-400/10 bg-[#07070a]/85 py-2 pl-4 pr-16 backdrop-blur-xl lg:px-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.14em] text-slate-500">
                <span className="hidden shrink-0 sm:inline">NINJA PROMAX</span>
                <ChevronRight size={12} className="hidden shrink-0 sm:block" />
                <span className="truncate text-red-200">{currentModule ? navText(currentModule).label : messages.app.commandCenter}</span>
                {currentTab && <><ChevronRight size={12} /><span className="truncate">{navText(currentModule!).tabs[currentTab.id] ?? currentTab.label}</span></>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <div className="hidden sm:block"><CommandPalette /></div>
              <span className="hidden rounded-full border border-red-400/15 bg-red-500/[.04] px-2 py-1 font-mono text-[9px] text-red-200/80 xl:inline-flex">CONTEXTO: ATIVO</span>
            </div>
          </header>

          {currentModule?.tabs && currentModule.tabs.length > 0 && (
            <div className="sticky top-14 z-20 overflow-x-auto border-b border-white/5 bg-[#07070a]/80 px-4 backdrop-blur-xl lg:px-6">
              <div className="flex min-w-max gap-1 py-2" role="tablist" aria-label={currentModule.label}>
                {currentModule.tabs.map((tab) => {
                  const active = tab.to === location.pathname;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => openTab(currentModule, tab.to)}
                      className={`rounded-lg border px-3 py-2 text-xs transition ${active ? "border-red-400/30 bg-red-500/[.10] text-white" : "border-transparent text-slate-500 hover:border-white/10 hover:text-slate-200"}`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {children}
        </section>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[70] bg-[#050508]/92 backdrop-blur-xl lg:hidden" role="dialog" aria-modal="true" aria-label={messages.app.menuCompleto}>
          <div className="absolute inset-x-0 bottom-0 top-0 overflow-y-auto border-b border-red-400/20 bg-[#08090e]/98 p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="font-mono text-[9px] tracking-[.2em] text-red-300">PROMAX/OS</p>
                <h2 className="mt-1 font-semibold text-white">{messages.app.menuCompleto}</h2>
              </div>
              <button type="button" aria-label={messages.app.fecharMenu} onClick={() => setMobileMenuOpen(false)} className="grid h-10 w-10 place-items-center rounded-lg border border-red-400/20 text-red-200"><X size={20} /></button>
            </div>
            <div className="mb-5"><CommandPalette /></div>
            <div className="space-y-3">
              {navigationRegistry.map((module) => (
                <div key={module.id} className="rounded-xl border border-white/5 bg-white/[.015] p-3">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => openModule(module)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      {(() => { const Icon = iconByGroup[module.group] ?? Activity; return <Icon size={17} className="shrink-0 text-red-300" />; })()}
                      <span className="truncate text-sm text-slate-200">{navText(module).label}</span>
                      {module.status === "soon" && <LockKeyhole size={13} className="text-slate-600" />}
                    </button>
                    <button type="button" aria-label={favorites.includes(module.id) ? `Remover ${navText(module).label} dos fixados` : `Fixar ${navText(module).label}`} onClick={() => toggleFavorite(module.id)} className="rounded-md p-2 text-slate-500 hover:text-red-200">
                      <Star size={15} fill={favorites.includes(module.id) ? "currentColor" : "none"} />
                    </button>
                  </div>
                  {module.tabs?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1 pl-8">
                      {module.tabs.map((tab) => (
                        <button key={tab.id} type="button" onClick={() => openTab(module, tab.to)} className="rounded-md border border-white/5 px-2 py-1.5 text-[10px] text-slate-500 hover:border-red-400/20 hover:text-slate-200">
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button type="button" aria-label={messages.app.abrirMenu} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)} className="fixed right-3 top-1.5 z-50 grid h-11 w-11 place-items-center rounded-xl border border-red-400/25 bg-[#09090c]/90 text-red-200 shadow-[0_0_30px_rgba(255,0,51,.12)] backdrop-blur-xl lg:hidden">
        <Menu size={20} />
      </button>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-red-400/20 bg-[#09090c]/96 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_40px_rgba(0,0,0,.3)] backdrop-blur-xl lg:hidden" aria-label={messages.app.navigation}>
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map(([id, label, Icon]) => {
            const module = navigationRegistry.find((item) => item.id === id);
            const active = currentModule?.id === id;
            return (
              <button key={id} type="button" aria-label={module ? navText(module).label : messages.app.commandMenu} onClick={() => id === "menu" ? setMobileMenuOpen(true) : module && openModule(module)} className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] transition ${active ? "bg-red-500/[.08] text-red-200" : "text-slate-500 hover:bg-red-500/[.06] hover:text-red-200"}`}>
                <Icon size={18} /><span className="w-full truncate text-center">{label}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setMobileMenuOpen(true)} className="hidden" aria-hidden="true" />
        </div>
      </nav>

      {soonModule && (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="ninja-soon-title">
          <div className="w-full max-w-md rounded-2xl border border-red-400/20 bg-[#0a0809] p-6 shadow-2xl">
            <div className="mb-4 flex items-center gap-3"><LockKeyhole className="text-red-300" /><div><p className="font-mono text-[9px] tracking-[.18em] text-red-300">{messages.app.emBreve}</p><h2 id="ninja-soon-title" className="mt-1 text-lg font-semibold text-white">{navText(soonModule).label}</h2></div></div>
            <p className="text-sm leading-6 text-slate-400">{navText(soonModule).description}</p>
            <div className="mt-5 flex justify-end"><button type="button" onClick={() => setSoonModule(null)} className="rounded-lg border border-red-400/20 px-4 py-2 text-sm text-slate-200 hover:bg-red-500/[.06]">Fechar</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function NavGroup({ title, icon: Icon, children, collapsible = false }: {
  title: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button
        type="button"
        onClick={() => collapsible && setOpen((value) => !value)}
        className="mb-1 flex w-full items-center gap-2 px-2 py-1.5 text-left font-mono text-[9px] tracking-[.16em] text-slate-600 hover:text-slate-300"
        aria-expanded={open}
      >
        <Icon size={12} />
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {collapsible && <ChevronRight size={12} className={open ? "rotate-90 transition" : "transition"} />}
      </button>
      {open && <div className="space-y-1">{children}</div>}
    </section>
  );
}

function ModuleLink({
  module, active, favorite, onToggleFavorite, onOpen,
}: {
  module: ModuleItem;
  active: boolean;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onOpen: () => void;
}) {
  const locale = useLocaleSettings();
  const messages = getMessages(locale.locale);
  const navigationMessages = messages.navigation as Record<string, { label: string; description: string; tabs: Record<string, string> }>;
  const translated = navigationMessages[module.id] ?? { label: module.label, tabs: {} };
  const moduleLabel = translated.label ?? module.label;
  const Icon = iconByGroup[module.group] ?? Activity;
  return (
    <div className={`group flex items-center rounded-lg border transition ${active ? "border-red-400/30 bg-gradient-to-r from-red-500/[.12] to-red-400/[.025] text-white shadow-[inset_2px_0_0_rgba(230,57,70,.8)]" : "border-transparent text-slate-400 hover:border-red-400/15 hover:bg-white/[.025] hover:text-white"}`}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left text-sm">
        <Icon size={16} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">{moduleLabel}</span>
        {module.status === "soon" && <LockKeyhole size={12} className="shrink-0 text-slate-600" />}
      </button>
      {onToggleFavorite && (
        <button type="button" aria-label={favorite ? `Remover ${moduleLabel} dos fixados` : `Fixar ${moduleLabel}`} onClick={onToggleFavorite} className="mr-1 rounded-md p-2 text-slate-600 opacity-0 transition hover:text-red-200 group-hover:opacity-100 focus:opacity-100">
          <Star size={13} fill={favorite ? "currentColor" : "none"} />
        </button>
      )}
    </div>
  );
}
