import { useSyncExternalStore } from "react";

/** Rest timer between manual group posts; shared across tabs/pages via localStorage. */
export type RestState = { endsAt: number | null; pausedLeftMs: number | null; groupName: string | null };
const KEY = "ninja-organica-rest";
const EMPTY: RestState = { endsAt: null, pausedLeftMs: null, groupName: null };
const subs = new Set<() => void>();
let cache: RestState = EMPTY; let raw: string | null = null;

function read(): RestState {
  if (typeof window === "undefined") return EMPTY;
  const r = window.localStorage.getItem(KEY);
  if (r !== raw) { raw = r; try { cache = r ? { ...EMPTY, ...JSON.parse(r) } : EMPTY; } catch { cache = EMPTY; } }
  return cache;
}
function write(s: RestState) { window.localStorage.setItem(KEY, JSON.stringify(s)); subs.forEach((f) => f()); }
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) subs.forEach((f) => f()); });

export const startRest = (minutes: number, groupName: string | null) => write({ endsAt: Date.now() + Math.max(1, minutes) * 60_000, pausedLeftMs: null, groupName });
export const pauseRest = () => { const s = read(); if (s.endsAt) write({ ...s, endsAt: null, pausedLeftMs: Math.max(0, s.endsAt - Date.now()) }); };
export const resumeRest = () => { const s = read(); if (s.pausedLeftMs != null) write({ ...s, endsAt: Date.now() + s.pausedLeftMs, pausedLeftMs: null }); };
export const stopRest = () => write(EMPTY);

export function useOrganicRest(): RestState {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, read, () => EMPTY);
}
