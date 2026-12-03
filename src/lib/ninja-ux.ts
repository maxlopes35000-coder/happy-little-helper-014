import { useCallback, useEffect, useMemo, useState } from "react";

export type DashboardWidgetLayout = { id: string; hidden: boolean };

const FILTER_PREFIX = "ninja:filter-state:";
const DASHBOARD_LAYOUT_KEY = "ninja:dashboard-layout:v1";
const UX_METRICS_KEY = "ninja:ux-observability:v1";

export function usePersistedFilter<T>(key: string, initial: T) {
  const storageKey = FILTER_PREFIX + key;
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }, [storageKey, value]);

  const reset = useCallback(() => {
    setValue(initial);
    try { sessionStorage.removeItem(storageKey); } catch { /* storage unavailable */ }
  }, [initial, storageKey]);

  return [value, setValue, reset] as const;
}

export function readDashboardLayout(ids: string[]): DashboardWidgetLayout[] {
  const fallback = ids.map((id) => ({ id, hidden: false }));
  if (typeof window === "undefined") return fallback;
  try {
    const stored = JSON.parse(localStorage.getItem(DASHBOARD_LAYOUT_KEY) ?? "null") as DashboardWidgetLayout[] | null;
    if (!Array.isArray(stored)) return fallback;
    const valid = stored.filter((item) => ids.includes(item.id));
    const known = new Set(valid.map((item) => item.id));
    return [...valid, ...fallback.filter((item) => !known.has(item.id))];
  } catch {
    return fallback;
  }
}

export function saveDashboardLayout(layout: DashboardWidgetLayout[]) {
  try { localStorage.setItem(DASHBOARD_LAYOUT_KEY, JSON.stringify(layout)); } catch { /* storage unavailable */ }
}

export function useDashboardLayout(ids: string[]) {
  // the caller may pass a new array each render; the joined key keeps the list stable while the ids are the same
  const idsKey = ids.join("|");
  const normalized = useMemo(() => (idsKey ? idsKey.split("|") : []), [idsKey]);
  const [layout, setLayout] = useState<DashboardWidgetLayout[]>(() => readDashboardLayout(normalized));

  useEffect(() => {
    setLayout(readDashboardLayout(normalized));
  }, [normalized]);

  const update = useCallback((next: DashboardWidgetLayout[]) => {
    const clean = next.filter((item) => normalized.includes(item.id));
    setLayout(clean);
    saveDashboardLayout(clean);
  }, [normalized]);

  const move = useCallback((id: string, direction: -1 | 1) => {
    const index = layout.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= layout.length) return;
    const next = layout.slice();
    const current = next[index];
    const destination = next[target];
    if (!current || !destination) return;
    next[index] = destination;
    next[target] = current;
    update(next);
  }, [layout, update]);

  const reorder = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    const next = layout.slice();
    const from = next.findIndex((item) => item.id === fromId);
    const to = next.findIndex((item) => item.id === toId);
    if (from < 0 || to < 0) return;
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    update(next);
  }, [layout, update]);

  const toggle = useCallback((id: string) => {
    update(layout.map((item) => item.id === id ? { ...item, hidden: !item.hidden } : item));
  }, [layout, update]);

  const reset = useCallback(() => update(normalized.map((id) => ({ id, hidden: false }))), [normalized, update]);

  return { layout, move, reorder, toggle, reset };
}

export function recordUxMetric(name: string, durationMs: number, metadata: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return;
  try {
    const key = UX_METRICS_KEY;
    const current = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown[];
    current.push({ name, durationMs: Math.round(durationMs), at: new Date().toISOString(), ...metadata });
    localStorage.setItem(key, JSON.stringify(current.slice(-200)));
  } catch { /* telemetry must never break product UX */ }
}

export function readUxMetrics() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(UX_METRICS_KEY) ?? "[]") as Array<Record<string, unknown>>;
  } catch {
    return [];
  }
}
