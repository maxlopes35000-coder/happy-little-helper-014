export type GoogleOAuthMode = "lovable" | "supabase";

/**
 * Decides whether Google OAuth uses Lovable Cloud managed auth or native Supabase OAuth.
 * Preserves Lovable Cloud by default; switches automatically when pointed at an external Supabase URL
 * or explicitly overridden via VITE_AUTH_PROVIDER_MODE.
 */
export function resolveGoogleOAuthMode(input: {
  supabaseUrl?: string | undefined;
  explicitMode?: string | undefined;
}): GoogleOAuthMode {
  const explicit = input.explicitMode?.trim().toLowerCase();
  if (explicit === "supabase") return "supabase";
  if (explicit === "lovable") return "lovable";

  const rawUrl = input.supabaseUrl?.trim();
  if (!rawUrl) return "lovable";

  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.endsWith(".lovable.cloud") || host === "lovable.cloud") return "lovable";
    return "supabase";
  } catch {
    return "lovable";
  }
}