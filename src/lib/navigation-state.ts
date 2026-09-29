import { useCallback, useEffect, useState } from "react";

const PINNED_KEY = "ninja-promax:navigation:pinned";
const RECENT_KEY = "ninja-promax:navigation:recent";
const LAST_TAB_KEY = "ninja-promax:navigation:last-tab";

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function useNavigationMemory() {
  const [pinned, setPinned] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [lastTabs, setLastTabs] = useState<Record<string, string>>({});

  useEffect(() => {
    setPinned(readList(PINNED_KEY));
    setRecent(readList(RECENT_KEY));
    try {
      const value = JSON.parse(window.localStorage.getItem(LAST_TAB_KEY) ?? "{}");
      if (value && typeof value === "object") setLastTabs(value);
    } catch {
      setLastTabs({});
    }
  }, []);

  const togglePinned = useCallback((id: string) => {
    setPinned((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [id, ...current].slice(0, 12);
      window.localStorage.setItem(PINNED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const rememberRecent = useCallback((id: string) => {
    setRecent((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 8);
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const rememberLastTab = useCallback((spaceId: string, moduleId: string) => {
    setLastTabs((current) => {
      const next = { ...current, [spaceId]: moduleId };
      window.localStorage.setItem(LAST_TAB_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { pinned, recent, lastTabs, togglePinned, rememberRecent, rememberLastTab };
}
