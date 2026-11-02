import { describe, expect, it } from "vitest";
import { buildPageFile, buildSeoPage, normalizeSiteUrl, seoChecklist, sitemapsBySite, slugify } from "./ninja-seo-auto";

describe("construtor de páginas SEO", () => {
  it("normaliza o domínio e exige https", () => {
    expect(normalizeSiteUrl("Meusite.com.br/")).toBe("https://meusite.com.br");
    expect(normalizeSiteUrl("https://www.loja.com/produto?x=1")).toBe("https://www.loja.com");
    expect(normalizeSiteUrl("http://loja.com")).toBeNull();
    expect(normalizeSiteUrl("localhost")).toBeNull();
    expect(normalizeSiteUrl("")).toBeNull();
  });

  it("gera endereço de página sem acentos", () => {
    expect(slugify("Curso de Pão Caseiro!")).toBe("curso-de-pao-caseiro");
    expect(slugify("  Blog / Dicas de Café ")).toBe("blog/dicas-de-cafe");
  });

  it("aponta título e descrição fora do tamanho", () => {
    const checks = seoChecklist({ siteUrl: "https://a.com", slug: "pagina", title: "Curto", metaDescription: "x".repeat(200), description: "y".repeat(50), imageUrl: "", priceCents: null, currency: null });
    const byId = Object.fromEntries(checks.map((c) => [c.id, c.ok]));
    expect(byId).toMatchObject({ site: true, slug: true, title: false, meta: false, body: false, image: true, price: true });
  });

  it("um sitemap por site, sem repetir endereços", () => {
    const maps = sitemapsBySite([{ site_url: "https://b.com", slug: "x" }, { site_url: "https://a.com", slug: "y" }, { site_url: "https://a.com", slug: "y" }]);
    expect(maps.map((m) => m.siteUrl)).toEqual(["https://a.com", "https://b.com"]);
    expect(maps[0]!.urls).toEqual(["https://a.com/y"]);
    expect(maps[0]!.xml).toContain("<loc>https://a.com/y</loc>");
  });

  it("arquivo final leva os dados estruturados e nunca inventa avaliação", () => {
    const build = buildSeoPage({ slug: "p", productName: "Kit", description: "Descrição real do kit", canonicalUrl: "https://a.com/p", locale: "pt-BR", priceCents: 4700, currency: "BRL", evidence: "OBSERVED" });
    const file = buildPageFile(build);
    expect(file).toContain('application/ld+json');
    expect(file).toContain('"price":"47.00"');
    expect(file).not.toContain("aggregateRating");
  });
});
