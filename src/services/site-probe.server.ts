import { checkPublicUrl } from "./campaign-prequalification";
import { probeLanding } from "./campaign-landing-probe.server";
import { countSitemapUrls, parseRobots, type SiteCheck } from "./site-health";

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** GET a public text file, following at most 3 redirects and re-validating each hop (anti-SSRF). */
export async function fetchPublicText(raw: string, fetcher: Fetcher = fetch): Promise<{ status: number | null; text: string; error?: string }> {
  let current = raw;
  for (let hop = 0; hop < 4; hop++) {
    const check = checkPublicUrl(current);
    if (!check.ok) return { status: null, text: "", error: check.reason };
    let res: Response;
    try { res = await fetcher(check.url.toString(), { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "user-agent": "NinjaPromax-SiteCheck/1.0" } }); }
    catch { return { status: null, text: "", error: "sem resposta" }; }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return { status: res.status, text: "", error: "redirect sem destino" };
      current = new URL(loc, check.url).toString();
      continue;
    }
    const text = res.ok ? (await res.text().catch(() => "")).slice(0, 500_000) : "";
    return { status: res.status, text };
  }
  return { status: null, text: "", error: "redirects demais" };
}

/** Records what the site actually answered right now. Nothing is guessed. */
export async function probeSite(baseUrl: string, fetcher: Fetcher = fetch): Promise<SiteCheck> {
  const [home, robotsRes] = await Promise.all([probeLanding(baseUrl, fetcher), fetchPublicText(`${baseUrl}/robots.txt`, fetcher)]);
  const robotsFound = robotsRes.status !== null && robotsRes.status < 400 && robotsRes.text.length > 0;
  const robots = robotsFound ? parseRobots(robotsRes.text) : { blocksAll: false, sitemapUrls: [] as string[] };
  const sitemapUrl = robots.sitemapUrls.find((u) => { try { return new URL(u).origin === baseUrl; } catch { return false; } }) ?? `${baseUrl}/sitemap.xml`;
  const sm = await fetchPublicText(sitemapUrl, fetcher);
  const count = sm.status !== null && sm.status < 400 ? countSitemapUrls(sm.text) : null;
  return {
    home: { reachable: Boolean(home?.reachable), status: home?.status ?? null, responseMs: home?.responseMs ?? null, hasTitle: Boolean(home?.hasTitle), hasMetaDescription: Boolean(home?.hasMetaDescription), error: home?.error ?? null },
    robots: { found: robotsFound, status: robotsRes.status, blocksAll: robots.blocksAll, sitemapUrls: robots.sitemapUrls.slice(0, 10), error: robotsRes.error ?? null },
    sitemap: { found: count !== null, status: sm.status, urlCount: count, url: sitemapUrl, error: sm.error ?? null },
  };
}
