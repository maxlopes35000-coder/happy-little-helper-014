/**
 * Vercel's Supabase marketplace integration keeps writing `SUPABASE_*` for the project it
 * was installed with, so this migration uses `NINJA_SUPABASE_*` for the new backend.
 * This bridge copies those values onto the legacy names at server start, before any route
 * module reads `process.env`, so generated clients keep working unchanged.
 */
type EnvLike = Record<string, string | undefined>;

/** Legacy name → names the deployment prefers, in order. */
const BRIDGED_KEYS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["SUPABASE_URL", ["NINJA_SUPABASE_URL"]],
  ["SUPABASE_ANON_KEY", ["NINJA_SUPABASE_PUBLISHABLE_KEY"]],
  ["SUPABASE_PUBLISHABLE_KEY", ["NINJA_SUPABASE_PUBLISHABLE_KEY"]],
  ["SUPABASE_SERVICE_ROLE_KEY", ["NINJA_SUPABASE_SERVICE_ROLE_KEY"]],
];

/** Overrides the legacy names only when a preferred value exists; anything else is left untouched. */
export function bridgeSupabaseEnv(env: EnvLike | undefined): void {
  if (!env) return;
  for (const [target, sources] of BRIDGED_KEYS) {
    for (const source of sources) {
      const value = env[source]?.trim();
      if (value) {
        env[target] = value;
        break;
      }
    }
  }
}

const runtime = (globalThis as { process?: { env?: EnvLike } }).process;

try {
  bridgeSupabaseEnv(runtime?.env);
} catch {
  // A read-only env keeps the legacy names; nothing to do.
}
