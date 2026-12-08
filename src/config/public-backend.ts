// Publishable (browser-safe) address of this app's own Supabase backend.
// These are NOT secrets: they are the same values every visitor's browser receives.
// Why this file exists: `.env` is git-ignored, so a build without VITE_SUPABASE_* used to fall
// back to the old Lovable Cloud project. Preview builds were signing in against the old project
// while the server validated against the new one, which produced "invalid_session", an empty
// Radar and no offers. vite.config.ts injects these values whenever the build environment lacks them.
export const PUBLIC_BACKEND = {
  VITE_SUPABASE_URL: "https://piyqajwbrhewxisgkzgg.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_AUqezeTsGaQ7QtbNP4neBg_y34EvrQi",
  VITE_SUPABASE_PROJECT_ID: "piyqajwbrhewxisgkzgg",
} as const;

export type PublicBackendKey = keyof typeof PUBLIC_BACKEND;

/** Server-side names that may carry the same publishable backend address during a build. */
const SERVER_FALLBACKS: Record<PublicBackendKey, readonly string[]> = {
  VITE_SUPABASE_URL: ["NINJA_SUPABASE_URL", "SUPABASE_URL"],
  VITE_SUPABASE_PUBLISHABLE_KEY: ["NINJA_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY"],
  VITE_SUPABASE_PROJECT_ID: [],
};

function projectRef(url: string | undefined): string | undefined {
  return /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(url?.trim() ?? "")?.[1];
}

function resolveValue(
  key: PublicBackendKey,
  loaded: Record<string, string | undefined>,
  serverEnv: Record<string, string | undefined>,
): string | undefined {
  const fromVite = loaded[key]?.trim();
  if (fromVite) return fromVite;

  for (const name of SERVER_FALLBACKS[key]) {
    const value = serverEnv[name]?.trim();
    if (value) return value;
  }

  // The project id can be derived from whichever URL we ended up using (never guessed).
  if (key === "VITE_SUPABASE_PROJECT_ID") {
    const url = loaded["VITE_SUPABASE_URL"]?.trim() || SERVER_FALLBACKS["VITE_SUPABASE_URL"].map((n) => serverEnv[n]?.trim()).find(Boolean);
    return projectRef(url);
  }
  return undefined;
}

/**
 * Returns Vite define entries only for the backend values the build environment is missing.
 * Prefers VITE_ variables, then NINJA_SUPABASE / SUPABASE server values, then the bundled
 * publishable defaults. Never reads or exposes a service-role key.
 */
export function missingBackendDefines(
  loaded: Record<string, string | undefined>,
  serverEnv: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const defines: Record<string, string> = {};
  for (const key of Object.keys(PUBLIC_BACKEND) as PublicBackendKey[]) {
    const value = resolveValue(key, loaded, serverEnv);
    if (!value) defines[`import.meta.env.${key}`] = JSON.stringify(PUBLIC_BACKEND[key]);
  }
  return defines;
}
