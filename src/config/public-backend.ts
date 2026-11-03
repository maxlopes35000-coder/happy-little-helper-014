// Publishable (browser-safe) address of this app's Lovable Cloud backend.
// These are NOT secrets: they are the same values every visitor's browser receives.
// Why this file exists: `.env` is git-ignored in this repository, so the published
// build received no VITE_SUPABASE_* values and the browser client fell back to an
// old, empty backend (login worked, but every screen showed "Nenhum projeto",
// the globe failed and connection buttons errored). vite.config.ts injects these
// values whenever the build environment does not provide them.
export const PUBLIC_BACKEND = {
  VITE_SUPABASE_URL: "https://c--87600a91-e101-4e0f-88e5-48641df5d25b-prod.lovable.cloud",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_aqvW-p3_as0OjmsfLNqpUQ_xRGfBZLV",
  VITE_SUPABASE_PROJECT_ID: "wubpydtahcffuiqpmcrc",
} as const;

export type PublicBackendKey = keyof typeof PUBLIC_BACKEND;

/** Returns Vite `define` entries only for the backend values the build environment is missing. */
export function missingBackendDefines(loaded: Record<string, string | undefined>): Record<string, string> {
  const defines: Record<string, string> = {};
  for (const key of Object.keys(PUBLIC_BACKEND) as PublicBackendKey[]) {
    const value = loaded[key];
    if (!value || !value.trim()) defines[`import.meta.env.${key}`] = JSON.stringify(PUBLIC_BACKEND[key]);
  }
  return defines;
}
