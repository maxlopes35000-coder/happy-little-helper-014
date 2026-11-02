/**
 * My sites (pure). A site is an https origin. The server check (site-probe.server.ts) records what it
 * actually saw — home page, robots.txt and sitemap.xml — and this module turns it into a checklist.
 * Search Console status is never inferred: without a connected Google account it is "não conectado".
 */
export type SiteCheck = {
  home: { reachable: boolean; status: number | null; responseMs: number | null; hasTitle: boolean; hasMetaDescription: boolean; error?: string | null };
  robots: { found: boolean; status: number | null; blocksAll: boolean; sitemapUrls: string[]; error?: string | null };
  sitemap: { found: boolean; status: number | null; urlCount: number | null; url: string | null; error?: string | null };
};

/** "https://Site.com/qualquer/coisa" → "https://site.com". Null when not https or not a public-looking host. */
export function normalizeBaseUrl(input: string): string | null {
  let u: URL;
  try { u = new URL(input.trim().includes("://") ? input.trim() : `https://${input.trim()}`); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) || host.endsWith(".local") || host.endsWith(".localhost") || host.endsWith(".internal")) return null;
  if (u.port && u.port !== "443") return null;
  return `https://${host}`;
}

/** robots.txt: does the "*" group disallow everything? Also lists declared sitemaps. */
export function parseRobots(text: string): { blocksAll: boolean; sitemapUrls: string[] } {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
  const sitemapUrls: string[] = [];
  let inStar = false;
  let groupHasRules = false;
  let blocksAll = false;
  for (const line of lines) {
    const [rawKey, ...rest] = line.split(":");
    const key = (rawKey ?? "").trim().toLowerCase();
    const value = rest.join(":").trim();
    if (key === "sitemap" && value) { sitemapUrls.push(value); continue; }
    if (key === "user-agent") {
      if (groupHasRules) { inStar = false; groupHasRules = false; }
      if (value === "*") inStar = true;
      continue;
    }
    if (key === "allow" || key === "disallow") {
      groupHasRules = true;
      if (inStar && key === "disallow" && value === "/") blocksAll = true;
      if (inStar && key === "allow" && value === "/") blocksAll = false;
    }
  }
  return { blocksAll, sitemapUrls };
}

/** Counts <loc> entries (urlset or sitemapindex). */
export function countSitemapUrls(xml: string): number | null {
  if (!/<(urlset|sitemapindex)[\s>]/i.test(xml)) return null;
  return (xml.match(/<loc>/gi) ?? []).length;
}

export type CheckItem = { label: string; state: "ok" | "atencao" | "falha"; detail: string };

export function checklist(c: SiteCheck | null): CheckItem[] {
  if (!c) return [];
  const items: CheckItem[] = [];
  items.push(c.home.reachable && c.home.status !== null && c.home.status < 400
    ? { label: "Site no ar", state: "ok", detail: `Respondeu ${c.home.status}${c.home.responseMs !== null ? ` em ${c.home.responseMs} ms` : ""}` }
    : { label: "Site no ar", state: "falha", detail: c.home.error ? `Não respondeu (${c.home.error})` : `Respondeu ${c.home.status ?? "sem código"}` });
  if (c.home.reachable) {
    items.push({ label: "Título da página inicial", state: c.home.hasTitle ? "ok" : "atencao", detail: c.home.hasTitle ? "Encontrado" : "Sem <title>" });
    items.push({ label: "Descrição para o Google", state: c.home.hasMetaDescription ? "ok" : "atencao", detail: c.home.hasMetaDescription ? "Encontrada" : "Sem meta description" });
  }
  items.push(!c.robots.found
    ? { label: "robots.txt", state: "atencao", detail: "Não encontrado (o Google segue mesmo assim)" }
    : c.robots.blocksAll ? { label: "robots.txt", state: "falha", detail: "Bloqueia o site inteiro (Disallow: /)" }
    : { label: "robots.txt", state: "ok", detail: c.robots.sitemapUrls.length ? `Indica ${c.robots.sitemapUrls.length} sitemap(s)` : "Encontrado" });
  items.push(c.sitemap.found
    ? { label: "Sitemap", state: c.sitemap.urlCount ? "ok" : "atencao", detail: c.sitemap.urlCount ? `${c.sitemap.urlCount} endereço(s)` : "Encontrado, mas vazio ou fora do formato" }
    : { label: "Sitemap", state: "atencao", detail: `Não encontrado${c.sitemap.url ? ` em ${c.sitemap.url}` : ""}` });
  return items;
}

/** SEO pages built in the app whose site matches this origin. */
export function pagesForSite<T extends { site_url: string }>(baseUrl: string, pages: T[]): T[] {
  return pages.filter((p) => normalizeBaseUrl(p.site_url) === baseUrl);
}
