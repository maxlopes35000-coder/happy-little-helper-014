import { useSyncExternalStore } from "react";

export type DisplayMode = "auto" | "mobile" | "desktop";
export type EffectsLevel = "full" | "reduced" | "off";
export type PeriodDays = 7 | 30 | 90;

export type ShellPreferences = {
  displayMode: DisplayMode;
  effects: EffectsLevel;
  effectIntensity: number;
  sound: boolean;
  periodDays: PeriodDays;
  compare: boolean;
  /** Radar Demonstration Mode: fictitious points with a DEMONSTRAÇÃO watermark, never mixed with real data. */
  radarDemo: boolean;
  /** Desktop sidebar hidden completely; remembered across modules and reloads. */
  sidebarCollapsed: boolean;
  /** 3D ambient ninja scene stays in standby until explicitly activated per session. */
  scene3dOnDemand: boolean;
};

export const DEFAULT_SHELL_PREFERENCES: ShellPreferences = {
  displayMode: "auto",
  effects: "full",
  effectIntensity: 100,
  sound: false,
  periodDays: 30,
  compare: true,
  radarDemo: false,
  sidebarCollapsed: false,
  scene3dOnDemand: true,
};

const STORAGE_KEY = "ninja:shell-preferences:v1";

export function parseShellPreferences(raw: unknown): ShellPreferences {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SHELL_PREFERENCES;
  return {
    displayMode: value.displayMode === "mobile" || value.displayMode === "desktop" || value.displayMode === "auto" ? value.displayMode : d.displayMode,
    effects: value.effects === "reduced" || value.effects === "off" || value.effects === "full" ? value.effects : d.effects,
    effectIntensity: typeof value.effectIntensity === "number" && Number.isFinite(value.effectIntensity) ? Math.min(100, Math.max(0, value.effectIntensity)) : d.effectIntensity,
    // Sound is opt-in: anything other than an explicit `true` keeps it off.
    sound: value.sound === true,
    periodDays: value.periodDays === 7 || value.periodDays === 90 || value.periodDays === 30 ? value.periodDays : d.periodDays,
    compare: typeof value.compare === "boolean" ? value.compare : d.compare,
    // Demo is opt-in: anything other than an explicit `true` keeps real data.
    radarDemo: value.radarDemo === true,
    sidebarCollapsed: value.sidebarCollapsed === true,
    scene3dOnDemand: value.scene3dOnDemand === false ? false : true,
  };
}

let state: ShellPreferences = DEFAULT_SHELL_PREFERENCES;
let loaded = false;
let scene3dSessionActive = false;
const listeners = new Set<() => void>();
const session3dListeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = parseShellPreferences(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    state = DEFAULT_SHELL_PREFERENCES;
  }
  applyToDocument(state);
}

export function applyToDocument(prefs: ShellPreferences) {
  if (typeof document === "undefined") return;
  const reducedBySystem = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const effects: EffectsLevel = reducedBySystem && prefs.effects === "full" ? "reduced" : prefs.effects;
  document.documentElement.dataset.ninjaEffects = effects;
  document.documentElement.style.setProperty("--ninja-effect-opacity", String(prefs.effectIntensity / 100));
}

export function getShellPreferences(): ShellPreferences {
  load();
  return state;
}

export function setShellPreferences(patch: Partial<ShellPreferences>) {
  load();
  state = parseShellPreferences({ ...state, ...patch });
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  applyToDocument(state);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Server snapshot is always the defaults so SSR and first client render match. */
export function useShellPreferences(): ShellPreferences {
  return useSyncExternalStore(subscribe, getShellPreferences, () => DEFAULT_SHELL_PREFERENCES);
}

export function getScene3dSessionActive(): boolean {
  return scene3dSessionActive;
}

export function setScene3dSessionActive(active: boolean) {
  if (scene3dSessionActive === active) return;
  scene3dSessionActive = active;
  session3dListeners.forEach((listener) => listener());
}

function subscribeScene3dSession(listener: () => void) {
  session3dListeners.add(listener);
  return () => session3dListeners.delete(listener);
}

export function useScene3dSessionActive(): boolean {
  return useSyncExternalStore(subscribeScene3dSession, getScene3dSessionActive, () => false);
}

/** Short, quiet confirmation tone. Only plays when the user turned sound on and after a user gesture. */
export function playUiTone(kind: "on" | "tick" = "tick") {
  if (typeof window === "undefined" || !state.sound) return;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = kind === "on" ? 660 : 420;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
    osc.onended = () => void ctx.close();
  } catch { /* audio unavailable */ }
}

export const periodLabel = (days: PeriodDays) => `Últimos ${days} dias`;
