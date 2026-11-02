import { describe, expect, it } from "vitest";
import { checklist, countSitemapUrls, normalizeBaseUrl, pagesForSite, parseRobots } from "./site-health";

describe("site health", () => {
  it("normaliza para a origem https e recusa http/local", () => {
    expect(normalizeBaseUrl("Loja.com.br/produtos?x=1")).toBe("https://loja.com.br");
    expect(normalizeBaseUrl("https://www.site.com:443/")).toBe("https://www.site.com");
    expect(normalizeBaseUrl("http://site.com")).toBeNull();
    expect(normalizeBaseUrl("https://localhost")).toBeNull();
    expect(normalizeBaseUrl("https://192.168.0.1")).toBeNull();
  });

  it("robots que bloqueia tudo para * é detectado; bloqueio só de outro robô não", () => {
    expect(parseRobots("User-agent: *\nDisallow: /").blocksAll).toBe(true);
    expect(parseRobots("User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin").blocksAll).toBe(false);
    expect(parseRobots("User-agent: *\nDisallow:\nSitemap: https://a.com/s.xml").sitemapUrls).toEqual(["https://a.com/s.xml"]);
  });

  it("conta endereços do sitemap e recusa arquivo fora do formato", () => {
    expect(countSitemapUrls("<urlset><url><loc>a</loc></url><url><loc>b</loc></url></urlset>")).toBe(2);
    expect(countSitemapUrls("<html>não é sitemap</html>")).toBeNull();
  });

  it("site fora do ar vira falha; robots bloqueando tudo vira falha", () => {
    const items = checklist({
      home: { reachable: false, status: null, responseMs: null, hasTitle: false, hasMetaDescription: false, error: "sem resposta" },
      robots: { found: true, status: 200, blocksAll: true, sitemapUrls: [] },
      sitemap: { found: false, status: 404, urlCount: null, url: null },
    });
    expect(items.find((i) => i.label === "Site no ar")?.state).toBe("falha");
    expect(items.find((i) => i.label === "robots.txt")?.state).toBe("falha");
    expect(items.find((i) => i.label === "Sitemap")?.state).toBe("atencao");
  });

  it("liga páginas de SEO ao site pela origem", () => {
    expect(pagesForSite("https://a.com", [{ site_url: "https://a.com/" }, { site_url: "https://b.com" }])).toHaveLength(1);
  });
});
