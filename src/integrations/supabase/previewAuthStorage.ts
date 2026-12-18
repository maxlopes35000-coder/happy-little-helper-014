// Browser-only Supabase session storage for the independent NINJA PROMAX deployment.
// No editor broker, cross-origin postMessage, or platform-specific preview dependency.
export interface BrowserAuthStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/** Return browser localStorage when available; SSR and restricted browsers stay memory-only. */
export function browserAuthStorage(): BrowserAuthStorage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const storage = window.localStorage;
    storage.getItem("__ninja_auth_storage_probe__");
    return storage;
  } catch {
    return undefined;
  }
}