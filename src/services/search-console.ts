/**
 * Search Console rules (pure). Data comes only from Google's Search Analytics for a VERIFIED property
 * returned by the connected account; a property is never guessed from the site address.
 */

export type SiteEntry = { siteUrl: string; permissionLevel?: string };
export type Resolution =
  | { status: "selected"; property: string }
  | { status: "escolher_propriedade"; candidates: string[] }
  | { status: "sem_propriedade" };

/** Domain properties cover the domain and its subdomains; URL-prefix properties cover that exact scheme/host/path. */
export function coversTarget(siteUrl: string, target: URL): boolean {
  if (siteUrl.startsWith("sc-domain:")) {
    const domain = siteUrl.slice("sc-domain:".length).toLowerCase();
    const host = target.hostname.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  }
  try {
    const prefix = new URL(siteUrl);
    const href = target.href.endsWith("/") ? target.href : `${target.href}/`;
    return href.startsWith(prefix.href);
  } catch { return false; }
}

export function verifiedEntries(json: unknown): SiteEntry[] {
  const list = (json as { siteEntry?: SiteEntry[] } | null)?.siteEntry ?? [];
  return list.filter((e) => typeof e.siteUrl === "string" && e.permissionLevel !== "siteUnverifiedUser");
}

/** One match → use it; several → the person chooses (no default); a saved choice must still be in the list. */
export function resolveProperty(entries: SiteEntry[], baseUrl: string, saved?: string | null): Resolution {
  let target: URL;
  try { target = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`); } catch { return { status: "sem_propriedade" }; }
  const matches = entries.filter((e) => coversTarget(e.siteUrl, target)).map((e) => e.siteUrl);
  if (saved && matches.includes(saved)) return { status: "selected", property: saved };
  if (!matches.length) return { status: "sem_propriedade" };
  if (matches.length === 1) return { status: "selected", property: matches[0]! };
  return { status: "escolher_propriedade", candidates: matches };
}

/** Last 28 complete days (Search Console publishes with ~3 days of delay). */
export function searchPeriod(now: Date): { start: string; end: string } {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 3));
  const start = new Date(end.getTime() - 27 * 86_400_000);
  const d = (x: Date) => x.toISOString().slice(0, 10);
  return { start: d(start), end: d(end) };
}

export type SearchRow = { key: string; clicks: number; impressions: number; ctr: number; position: number };
export type SearchSnapshot = { totals: Omit<SearchRow, "key"> | null; queries: SearchRow[]; pages: SearchRow[]; countries: SearchRow[] };

export function parseRows(json: unknown): SearchRow[] {
  const rows = (json as { rows?: Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }> } | null)?.rows ?? [];
  return rows
    .filter((r) => Number.isFinite(Number(r.impressions)))
    .map((r) => ({ key: (r.keys ?? []).join(" · "), clicks: Number(r.clicks ?? 0), impressions: Number(r.impressions ?? 0), ctr: Number(r.ctr ?? 0), position: Number(r.position ?? 0) }));
}

/** Totals come from the no-dimension query; no rows = Google had no impressions to report (shown as "sem dados", not as zero traffic proof). */
export function parseTotals(json: unknown): SearchSnapshot["totals"] {
  const r = parseRows(json)[0];
  return r ? { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position } : null;
}

/** Search Console country codes are ISO 3166-1 alpha-3 lower case ("bra"). */
const ALPHA3_TO_2: Record<string, string> = { bra: "BR", prt: "PT", usa: "US", mex: "MX", esp: "ES", arg: "AR", col: "CO", chl: "CL", per: "PE", fra: "FR", deu: "DE", gbr: "GB", ita: "IT", can: "CA", jpn: "JP", ind: "IN", aus: "AU", zaf: "ZA", ago: "AO", moz: "MZ", ury: "UY", ecu: "EC", bol: "BO", pry: "PY", irl: "IE", nzl: "NZ", che: "CH", aut: "AT", bel: "BE", nld: "NL" };
export const countryCode = (alpha3: string) => ALPHA3_TO_2[alpha3.toLowerCase()] ?? alpha3.toUpperCase();

/** Meta tag Google returned (complete element) → its content value, for showing and checking. */
export function metaContent(tag: string): string | null {
  const m = tag.match(/<meta\s+name=["']google-site-verification["']\s+content=["']([^"']+)["']/i);
  return m ? m[1]! : null;
}
