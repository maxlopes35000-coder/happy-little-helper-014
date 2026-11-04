// Pure rules for Google Analytics browser tracking.
// Only the published site is measured: editor preview, dev server and iframes
// would mix test visits into real traffic.

export function isValidMeasurementId(id: string | undefined | null): id is string {
  return typeof id === "string" && /^G-[A-Z0-9]{4,}$/.test(id.trim());
}

export function shouldTrackHost(input: { hostname: string; isDev: boolean; inIframe: boolean }): boolean {
  const host = input.hostname.toLowerCase();
  if (input.isDev || input.inIframe) return false;
  if (host === "localhost" || host === "127.0.0.1") return false;
  if (host.startsWith("id-preview--") || host.endsWith(".lovableproject.com")) return false;
  return true;
}

// Only the path is sent: query strings and hashes can carry sign-in or
// password-reset tokens, which must never reach a third party.
export function trackablePagePath(pathname: string): string {
  const clean = pathname.split(/[?#]/)[0] || "/";
  return clean.startsWith("/") ? clean : `/${clean}`;
}
