import { useLocation, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity, Bot, Database, Funnel, LayoutDashboard, LogOut, Radar, ShieldCheck, ShoppingCart,
  Settings, Search, Megaphone, Globe, Menu, X, Star, Clock3, ChevronRight, LockKeyhole, Plug,
  Clapperboard, LifeBuoy, Factory, PanelLeftClose, PanelLeftOpen, Building2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { IglooMotion } from "./IglooMotion";
import { getMessages, useLocaleSettings } from "@/i18n/runtime";
import {
  navigationRegistry, findModuleByPath, moduleHref, tabHref, tabStatus,
  type ModuleItem, type ModuleStatus,
} from "@/config/navigation-registry";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { AlertsBell, EffectsMenu, PeriodPicker, ProjectSwitcher, SyncButton } from "@/components/layout/TopBar";
import { setShellPreferences, useShellPreferences } from "@/lib/shell-preferences";
import { useSignedIn } from "@/lib/session-retry";
import { MascoteNinjaMount } from "@/components/promax/MascoteNinjaMount";
import { OrganicRestToast } from "@/components/organic/OrganicRestToast";
import { sectionColorVar } from "@/config/section-colors";
import { useSecao } from "@/lib/design/hooks";
import { FundoVivo } from "@/components/ninja-ui/FundoVivo";
import { Emblema3D } from "@/components/ninja-ui/Emblema3D";
import { ImmersiveEnvironment } from "./ImmersiveEnvironment";
import { Button } from "@/components/ui/button";

type IconType = ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;

const iconByModule: Record<string, IconType> = {
  turbo: Building2,
  overview: LayoutDashboard,
  ai: Bot,
  radar: Radar,
  "ads-library": Search,
  campaigns: Funnel,
  creator: Clapperboard,
  factory: Factory,
  seo: Globe,
  sales: ShoppingCart,
  data: Database,
  automation: Megaphone,
  integrations: Plug,
  security: ShieldCheck,
  settings: Settings,
  help: LifeBuoy,
};
const moduleIcon = (id: string): IconType => iconByModule[id] ?? Activity;

const mobileItems = [
  ["overview", "Visão geral", LayoutDashboard],
  ["campaigns", "Campanhas", Funnel],
  ["radar", "Radar", Radar],
  ["ai", "IA", Bot],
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

function StatusBadge({ status }: { status: ModuleStatus }) {
  if (status === "live") return null;
  return status === "beta"
    ? <span className="shrink-0 rounded border border-[#FF6600]/40 px-1 font-mono text-[8px] tracking-wider text-[#FF6600]">BETA</span>
    : <span className="inline-flex shrink-0 items-center gap-1 rounded border border-white/10 px-1 font-mono text-[8px] tracking-wider text-slate-500"><LockKeyhole size={9} />EM BREVE</span>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const locale = useLocaleSettings();
  const messages = getMessages(locale.locale);
  const navigationMessages = messages.navigation as Record<string, { label: string; description: string; tabs: Record<string, string> }>;
  const navLabel = (module: ModuleItem) => navigationMessages[module.id]?.label ?? module.label;
  const tabLabel = (module: ModuleItem, tabId: string, fallback: string) => navigationMessages[module.id]?.tabs?.[tabId] ?? fallback;
  const prefs = useShellPreferences();
  // Every screen inside the shell needs a signed-in person: a visitor without a session goes to the sign-in page
  // (and comes back to this screen afterwards) instead of seeing empty panels that look broken.
  const signedIn = useSignedIn();
  const [redirected, setRedirected] = useState(false);
  useEffect(() => {
    // Once only, and never from the sign-in page itself (the shell can stay mounted while the route changes).
    if (signedIn !== false || redirected || location.pathname.startsWith("/auth")) return;
    setRedirected(true);
    const back = `${location.pathname}${location.searchStr ?? ""}`;
    void navigate({ href: `/auth?next=${encodeURIComponent(back)}`, replace: true });
  }, [signedIn, redirected, location.pathname, location.searchStr, navigate]);
  const forcedLayout = prefs.displayMode === "auto" ? undefined : prefs.displayMode;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setFavorites(readList(FAVORITES_KEY));
    setRecents(readList(RECENTS_KEY));
  }, []);

  // Pause ambient animations while the tab is hidden (saves battery/CPU).
  useEffect(() => {
    const sync = () => { document.documentElement.dataset.ninjaHidden = document.hidden ? "true" : "false"; };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const searchStr = typeof location.searchStr === "string" ? location.searchStr : "";
  const { module: currentModule, tab: currentTab } = useMemo(
    () => findModuleByPath(location.pathname, searchStr),
    [location.pathname, searchStr],
  );
  const soonModuleId = location.pathname.startsWith("/em-breve/") ? location.pathname.split("/")[2] : undefined;
  const activeModuleId = currentModule?.id ?? soonModuleId;
  const compactOffice = activeModuleId === "turbo";
  const secaoAtual = useSecao(activeModuleId);

  useEffect(() => {
    if (activeModuleId) setExpanded(activeModuleId);
  }, [activeModuleId]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const recordRecent = useCallback((id: string) => {
    setRecents((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 8);
      writeList(RECENTS_KEY, next);
      return next;
    });
  }, []);

  const currentModuleId = currentModule?.id;
  useEffect(() => {
    if (currentModuleId) recordRecent(currentModuleId);
  }, [currentModuleId, recordRecent]);

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current].slice(0, 8);
      writeList(FAVORITES_KEY, next);
      return next;
    });
  };

  const go = (href: string) => {
    setMobileMenuOpen(false);
    void navigate({ to: href as never });
  };

  const favoriteModules = favorites.map((id) => navigationRegistry.find((item) => item.id === id)).filter((item): item is ModuleItem => Boolean(item));
  const recentModules = recents.map((id) => navigationRegistry.find((item) => item.id === id)).filter((item): item is ModuleItem => Boolean(item) && !favorites.includes(item?.id ?? ""));

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const tabModule = currentModule ?? navigationRegistry.find((m) => m.id === soonModuleId);
  const activeTabId = currentTab?.id ?? (soonModuleId ? new URLSearchParams(searchStr).get("aba") ?? undefined : undefined);

  return (
    <div data-layout={forcedLayout} data-secao={secaoAtual} style={{ "--section-color": sectionColorVar(activeModuleId) } as React.CSSProperties} className="ninja-app-shell min-h-screen overflow-x-clip bg-[#050508] pb-24 text-slate-100 lg:pb-0">
      <FundoVivo galaxia />
      {!compactOffice && <ImmersiveEnvironment moduleId={activeModuleId} pathname={location.pathname} />}
      <IglooMotion pathname={location.pathname} />
      <div className="ninja-smoke ninja-smoke-a" aria-hidden="true" />
      <div className="ninja-smoke ninja-smoke-b" aria-hidden="true" />
      <div className="ninja-laser-sweep" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 opacity-60 [background:radial-gradient(circle_at_70%_20%,rgba(255,0,51,.06),transparent_30%),linear-gradient(rgba(255,255,255,.014)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.014)_1px,transparent_1px)] [background-size:auto,42px_42px,42px_42px]" />

      <div className="relative flex min-h-screen">
        <aside data-collapsed={prefs.sidebarCollapsed ? "true" : "false"} className="ninja-desktop-only ninja-sidebar sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-white/[.06] bg-[#0A0B0F]/95 p-3 lg:flex">
          <div className="flex items-center gap-3 border-b border-white/[.06] px-2 pb-4 pt-2">
            <div className="ninja-brand-mark relative grid h-10 w-10 place-items-center rounded-lg font-black">
              <span className="text-lg">N</span>
              <span className="ninja-led absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#FF0033] shadow-[0_0_10px_#FF0033]" />
            </div>
            <div className="min-w-0">
              <b className="block truncate text-sm tracking-[.13em]">NINJA PROMAX</b>
              <p className="mt-0.5 truncate font-mono text-[8px] tracking-[.22em] text-slate-500">{messages.app.digitalBusinessOs}</p>
            </div>
            <button type="button" onClick={() => setShellPreferences({ sidebarCollapsed: true })} aria-label="Recolher barra lateral" title="Recolher barra lateral" className="ninja-sidebar-toggle ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 text-slate-400 hover:border-[var(--section-color,#FF4D4D)] hover:text-slate-100"><PanelLeftClose size={16} /></button>
          </div>

          <nav className="mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 [scrollbar-width:thin]" aria-label={messages.app.navigation}>
            {favoriteModules.length > 0 && (
              <ShortcutGroup title={messages.app.favoritos} icon={Star}>
                {favoriteModules.map((m) => (
                  <ShortcutLink key={m.id} label={navLabel(m)} icon={moduleIcon(m.id)} active={activeModuleId === m.id} onOpen={() => go(moduleHref(m))} />
                ))}
              </ShortcutGroup>
            )}
            {recentModules.length > 0 && (
              <ShortcutGroup title={messages.app.recentes} icon={Clock3}>
                {recentModules.slice(0, 4).map((m) => (
                  <ShortcutLink key={m.id} label={navLabel(m)} icon={moduleIcon(m.id)} active={activeModuleId === m.id} onOpen={() => go(moduleHref(m))} />
                ))}
              </ShortcutGroup>
            )}

            <div>
              <p className="mb-1 px-2 font-mono text-[9px] tracking-[.16em] text-slate-600">ESPAÇOS</p>
              <div className="space-y-0.5">
                {navigationRegistry.map((m) => {
                  const Icon = moduleIcon(m.id);
                  const active = activeModuleId === m.id;
                  const open = expanded === m.id && (m.tabs?.length ?? 0) > 0;
                  return (
                    <div key={m.id}>
                      <div className={`group flex items-center rounded-lg border transition ${active ? "border-white/10 bg-white/[.03] text-white shadow-[inset_2px_0_0_var(--section-color)]" : "border-transparent text-slate-400 hover:bg-white/[.025] hover:text-white"}`}>
                        <Button variant="ghost" type="button" onClick={() => go(moduleHref(m))} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left text-sm">
                          <Icon size={16} className={`shrink-0 transition-opacity ${active ? "opacity-100 drop-shadow-[0_0_6px_currentColor]" : "opacity-70 group-hover:opacity-100"}`} style={{ color: sectionColorVar(m.id) }} />
                          <span className="min-w-0 flex-1 truncate">{navLabel(m)}</span>
                          <StatusBadge status={m.status} />
                        </Button>
                        <Button variant="ghost" type="button" aria-label={favorites.includes(m.id) ? `Remover ${navLabel(m)} dos fixados` : `Fixar ${navLabel(m)}`} onClick={() => toggleFavorite(m.id)} className={`rounded-md p-1.5 transition hover:text-white focus-visible:ring-2 focus-visible:ring-[var(--acc)] ${favorites.includes(m.id) ? "text-[var(--section-color)]" : "text-slate-400"}`}>
                          <Star size={12} fill={favorites.includes(m.id) ? "currentColor" : "none"} />
                        </Button>
                        {(m.tabs?.length ?? 0) > 0 && (
                          <Button variant="ghost" type="button" aria-label={open ? `Recolher ${navLabel(m)}` : `Expandir ${navLabel(m)}`} aria-expanded={open} onClick={() => setExpanded(open ? null : m.id)} className="mr-1 rounded-md p-1.5 text-slate-600 hover:text-slate-200">
                            <ChevronRight size={13} className={`transition-transform ${open ? "rotate-90" : ""}`} />
                          </Button>
                        )}
                      </div>
                      {open && (
                        <div className="mb-1 ml-5 mt-0.5 space-y-0.5 border-l border-white/[.06] pl-3">
                          {m.tabs?.map((t) => {
                            const status = tabStatus(m, t);
                            const tabActive = active && activeTabId === t.id;
                            return (
                              <Button variant="ghost" key={t.id} type="button" onClick={() => go(tabHref(m, t))} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${tabActive ? "bg-white/[.04] text-white" : status === "soon" ? "text-slate-600 hover:text-slate-400" : "text-slate-400 hover:text-white"}`}>
                                <span className="min-w-0 flex-1 truncate">{tabLabel(m, t.id, t.label)}</span>
                                <StatusBadge status={status} />
                              </Button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </nav>

          <Button variant="ghost" onClick={signOut} className="mt-3 flex w-full items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm text-slate-400 transition hover:border-red-400/40 hover:text-white">
            <LogOut size={16} />{messages.app.sair}
          </Button>
        </aside>

        <section className="ninja-conteudo min-w-0 flex-1">
          <header className="ninja-topbar sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-white/[.06] bg-[#07080B]/90 px-4 py-2 backdrop-blur-xl lg:px-5">
            {prefs.sidebarCollapsed && <button type="button" onClick={() => setShellPreferences({ sidebarCollapsed: false })} aria-label="Abrir barra lateral" title="Abrir barra lateral" className="ninja-sidebar-toggle hidden h-9 w-9 shrink-0 place-items-center rounded-md border border-white/10 text-slate-300 hover:border-[var(--section-color,#FF4D4D)] hover:text-slate-100 lg:grid"><PanelLeftOpen size={17} /></button>}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.14em] text-slate-500">
                <Emblema3D secao={secaoAtual} />
                <span className="hidden shrink-0 2xl:inline">NINJA PROMAX</span>
                <ChevronRight size={12} className="hidden shrink-0 2xl:block" />
                <span className="truncate text-slate-200">{tabModule ? navLabel(tabModule) : messages.app.commandCenter}</span>
                {tabModule && activeTabId && (() => {
                  const t = tabModule.tabs?.find((x) => x.id === activeTabId);
                  return t ? <><ChevronRight size={12} className="hidden shrink-0 sm:block" /><span className="hidden truncate sm:inline">{tabLabel(tabModule, t.id, t.label)}</span></> : null;
                })()}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="hidden md:block"><ProjectSwitcher /></div>
              <div className="hidden md:block"><PeriodPicker /></div>
              <CommandPalette />
              <AlertsBell />
              <div className="hidden md:block"><SyncButton /></div>
              <div className="hidden md:block"><EffectsMenu /></div>
            </div>
          </header>

          {tabModule?.tabs && tabModule.tabs.length > 0 && (
            <div className="sticky top-14 z-20 overflow-x-auto border-b border-white/[.05] bg-[#07080B]/85 px-4 backdrop-blur-xl [scrollbar-width:none] lg:px-5">
              <div className="flex min-w-max gap-1 py-2" role="tablist" aria-label={navLabel(tabModule)}>
                {tabModule.tabs.map((t) => {
                  const active = t.id === activeTabId;
                  const status = tabStatus(tabModule, t);
                  return (
                    <Button variant="ghost"
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => go(tabHref(tabModule, t))}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition ${active ? "border-white/10 bg-white/[.04] text-white shadow-[inset_0_-2px_0_var(--section-color)]" : status === "soon" ? "border-transparent text-slate-600 hover:text-slate-400" : "border-transparent text-slate-400 hover:border-white/10 hover:text-white"}`}
                    >
                      {tabLabel(tabModule, t.id, t.label)}
                      {status === "soon" && <LockKeyhole size={10} />}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          <div key={location.pathname} className="ninja-route-view">{children}</div>
        </section>
      </div>

      {mobileMenuOpen && (
        <div className="ninja-mobile-block fixed inset-0 z-[70] bg-[#050508]/95 backdrop-blur-xl lg:hidden" role="dialog" aria-modal="true" aria-label={messages.app.menuCompleto}>
          <div className="absolute inset-0 overflow-y-auto p-4 pb-28">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-[9px] tracking-[.2em] text-red-300">NINJA PROMAX</p>
                <h2 className="mt-1 font-semibold text-white">{messages.app.menuCompleto}</h2>
              </div>
              <Button variant="ghost" type="button" aria-label={messages.app.fecharMenu} onClick={() => setMobileMenuOpen(false)} className="grid h-11 w-11 place-items-center rounded-lg border border-white/10 text-slate-200"><X size={20} /></Button>
            </div>
            <div className="mb-3"><ProjectSwitcher compact /></div>
            <div className="mb-4 flex flex-wrap gap-2"><PeriodPicker /><SyncButton /><EffectsMenu /></div>
            <div className="space-y-2">
              {navigationRegistry.map((m) => {
                const Icon = moduleIcon(m.id);
                const open = expanded === m.id;
                const hasTabs = (m.tabs?.length ?? 0) > 0;
                return (
                  <div key={m.id} className={`rounded-xl border bg-[#0D0E12] ${activeModuleId === m.id ? "border-red-400/25" : "border-white/[.06]"}`}>
                    <div className="flex items-center">
                      <Button variant="ghost" type="button" onClick={() => (hasTabs ? setExpanded(open ? null : m.id) : go(moduleHref(m)))} aria-expanded={hasTabs ? open : undefined} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-3 text-left">
                        <Icon size={17} className={`shrink-0 ${activeModuleId === m.id ? "opacity-100" : "opacity-75"}`} style={{ color: sectionColorVar(m.id) }} />
                        <span className="min-w-0 flex-1 truncate text-sm text-slate-100">{navLabel(m)}</span>
                        <StatusBadge status={m.status} />
                        {hasTabs && <ChevronRight size={15} className={`shrink-0 text-slate-500 transition-transform ${open ? "rotate-90" : ""}`} />}
                      </Button>
                      <Button variant="ghost" type="button" aria-label={favorites.includes(m.id) ? `Remover ${navLabel(m)} dos fixados` : `Fixar ${navLabel(m)}`} onClick={() => toggleFavorite(m.id)} className="grid h-12 w-11 place-items-center text-slate-500 hover:text-red-200">
                        <Star size={15} fill={favorites.includes(m.id) ? "currentColor" : "none"} />
                      </Button>
                    </div>
                    {open && hasTabs && (
                      <div className="grid gap-1 border-t border-white/[.05] p-2">
                        {m.tabs?.map((t) => {
                          const status = tabStatus(m, t);
                          return (
                            <Button variant="ghost" key={t.id} type="button" onClick={() => go(tabHref(m, t))} className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm ${status === "soon" ? "text-slate-500" : "text-slate-200 hover:bg-white/[.04]"}`}>
                              <span className="min-w-0 flex-1 truncate">{tabLabel(m, t.id, t.label)}</span>
                              <StatusBadge status={status} />
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <Button variant="ghost" onClick={signOut} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-400 hover:text-white">
              <LogOut size={16} />{messages.app.sair}
            </Button>
          </div>
        </div>
      )}

      <nav className="ninja-mobile-block fixed inset-x-0 bottom-0 z-40 border-t border-white/[.08] bg-[#0A0B0F]/96 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden" aria-label="Atalhos">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {mobileItems.map(([id, label, Icon]) => {
            const m = navigationRegistry.find((item) => item.id === id);
            const active = activeModuleId === id;
            return (
              <Button variant="ghost" key={id} type="button" aria-current={active ? "page" : undefined} onClick={() => m && go(moduleHref(m))} className={`relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] transition ${active ? "text-white" : "text-slate-500 hover:text-slate-200"}`}>
                {active && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-[var(--section-color)] shadow-[0_0_8px_var(--section-color)]" />}
                <Icon size={19} style={active ? { color: sectionColorVar(id) } : undefined} /><span className="w-full truncate text-center">{label}</span>
              </Button>
            );
          })}
          <Button variant="ghost" type="button" aria-label={messages.app.menuCompleto} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)} className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] text-slate-500 hover:text-slate-200">
            <Menu size={19} /><span>Menu</span>
          </Button>
        </div>
      </nav>

      {signedIn && !compactOffice && <MascoteNinjaMount />}
      {signedIn && <OrganicRestToast />}
    </div>
  );
}

function ShortcutGroup({ title, icon: Icon, children }: { title: string; icon: IconType; children: React.ReactNode }) {
  return (
    <section>
      <p className="mb-1 flex items-center gap-2 px-2 font-mono text-[9px] tracking-[.16em] text-slate-600"><Icon size={11} />{title}</p>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

function ShortcutLink({ label, icon: Icon, active, onOpen }: { label: string; icon: IconType; active: boolean; onOpen: () => void }) {
  return (
    <Button variant="ghost" type="button" onClick={onOpen} className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-xs transition ${active ? "text-white" : "text-slate-500 hover:text-white"}`}>
      <Icon size={14} className="shrink-0" /><span className="truncate">{label}</span>
    </Button>
  );
}
