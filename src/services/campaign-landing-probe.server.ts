import { checkPublicUrl, type LandingSignals } from "./campaign-prequalification";

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** Sonda server-side: segue no máximo 3 redirects, revalidando cada destino (anti-SSRF). */
export async function probeLanding(raw: string, fetcher: Fetcher = fetch, now: () => number = Date.now): Promise<LandingSignals> {
  let current = raw;
  const startedAt = now();
  for (let hop = 0; hop < 4; hop++) {
    const check = checkPublicUrl(current);
    if (!check.ok) return { reachable: false, status: null, responseMs: null, https: false, hasTitle: false, hasMetaDescription: false, text: "", error: check.reason };
    let res: Response;
    try {
      res = await fetcher(check.url.toString(), { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "user-agent": "NinjaPromax-Prequal/1.0" } });
    } catch {
      return { reachable: false, status: null, responseMs: null, https: check.url.protocol === "https:", hasTitle: false, hasMetaDescription: false, text: "", error: "sem resposta" };
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return { reachable: false, status: res.status, responseMs: null, https: false, hasTitle: false, hasMetaDescription: false, text: "", error: "redirect sem destino" };
      current = new URL(loc, check.url).toString();
      continue;
    }
    const responseMs = now() - startedAt;
    const html = (await res.text().catch(() => "")).slice(0, 200_000);
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
    const meta = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, " ").trim() ?? "";
    return { reachable: true, status: res.status, responseMs, https: check.url.protocol === "https:", hasTitle: title.length > 0, hasMetaDescription: meta.length > 0, text: `${title} ${meta} ${h1}`.toLowerCase() };
  }
  return { reachable: false, status: null, responseMs: null, https: false, hasTitle: false, hasMetaDescription: false, text: "", error: "redirects demais" };
}
