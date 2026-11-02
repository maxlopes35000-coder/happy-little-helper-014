export type SeoEvidence = "OBSERVED" | "ESTIMATED" | "DEMO";
export type SeoPageKind = "landing" | "product" | "offer" | "checkout";
export type SeoLocale = { language: string; country: string; url: string };

export type SeoPageInput = {
  slug: string;
  productName: string;
  description: string;
  canonicalUrl: string;
  locale: string;
  title?: string;
  metaDescription?: string;
  imageUrl?: string;
  priceCents?: number;
  currency?: string;
  reviews?: Array<{ rating: number; count: number }>;
  alternateLocales?: SeoLocale[];
  evidence: SeoEvidence;
};

export type SeoBuild = {
  html: string;
  sitemapEntry: string;
  robotsPath: string;
  hreflang: string[];
  schema: Record<string, unknown>;
  warnings: string[];
};

const CURRENCIES = new Set(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]);

function absoluteHttps(value: string): string {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("SEO URLs must use HTTPS");
  return url.toString();
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export function buildSeoPage(input: SeoPageInput): SeoBuild {
  if (!input.slug.trim() || !input.productName.trim() || !input.description.trim()) throw new Error("SEO page requires slug, product name and description");
  const canonical = absoluteHttps(input.canonicalUrl);
  const title = (input.title?.trim() || input.productName.trim()).slice(0, 60);
  const description = (input.metaDescription?.trim() || input.description.trim()).slice(0, 160);
  const warnings: string[] = [];
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.productName.trim(),
    description: input.description.trim(),
    url: canonical,
  };
  if (input.imageUrl) schema.image = absoluteHttps(input.imageUrl);
  if (input.priceCents !== undefined && input.currency && CURRENCIES.has(input.currency.toUpperCase())) {
    schema.offers = { "@type": "Offer", priceCurrency: input.currency.toUpperCase(), price: (input.priceCents / 100).toFixed(2), url: canonical };
  }
  const realReviews = (input.reviews ?? []).filter((review) => Number.isFinite(review.rating) && review.rating >= 1 && review.rating <= 5 && Number.isInteger(review.count) && review.count > 0);
  if (realReviews.length > 0 && input.evidence === "OBSERVED") {
    const totalCount = realReviews.reduce((sum, review) => sum + review.count, 0);
    const weighted = realReviews.reduce((sum, review) => sum + review.rating * review.count, 0) / totalCount;
    schema.aggregateRating = { "@type": "AggregateRating", ratingValue: weighted.toFixed(2), reviewCount: totalCount };
  } else {
    warnings.push("AggregateRating bloqueado até existir review real e observado.");
  }
  if (input.evidence !== "OBSERVED") warnings.push("Publicação operacional deve preservar a evidência como ESTIMATED/DEMO até dados reais existirem.");
  const alternates = (input.alternateLocales ?? []).map((locale) => {
    const href = absoluteHttps(locale.url);
    return '<link rel="alternate" hreflang="' + escapeHtml(locale.language + "-" + locale.country) + '" href="' + escapeHtml(href) + '" />';
  });
  const html = `<!doctype html><html lang="${escapeHtml(input.locale)}"><head><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"/><link rel="canonical" href="${escapeHtml(canonical)}"/>${alternates.join("")}</head><body><main><h1>${escapeHtml(input.productName)}</h1><p>${escapeHtml(input.description)}</p></main></body></html>`;
  return { html, sitemapEntry: "<url><loc>" + escapeHtml(canonical) + "</loc></url>", robotsPath: "/robots.txt", hreflang: alternates, schema, warnings };
}

export function buildSitemapXml(urls: string[]): string {
  const safeUrls = urls.map(absoluteHttps);
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + safeUrls.map((url) => "<url><loc>" + escapeHtml(url) + "</loc></url>").join("") + "</urlset>";
}

export function buildSearchConsoleSubmission(url: string) {
  return { endpoint: "https://searchconsole.googleapis.com/indexing/v3/urlNotifications:publish", body: { url: absoluteHttps(url), type: "URL_UPDATED" }, note: "Solicitação oficial; não há promessa de indexação instantânea." };
}

export function buildIndexingSubmission(url: string, contentType: "JobPosting" | "BroadcastEvent" | "unsupported" = "unsupported") {
  if (contentType === "unsupported") {
    return {
      allowed: false,
      endpoint: "https://indexing.googleapis.com/v3/urlNotifications:publish",
      note: "Google Indexing API is not a general-purpose indexing guarantee; unsupported page types remain blocked.",
    };
  }
  return { allowed: true, ...buildSearchConsoleSubmission(url), contentType };
}

export function buildHreflangSet(locales: SeoLocale[]): SeoLocale[] {
  return locales.map((locale) => ({ ...locale, url: absoluteHttps(locale.url) }));
}

// ───────────── Page builder for the user's own site (pure) ─────────────

/** "Meusite.com/" or "https://www.meusite.com/x" → "https://www.meusite.com" (origin only, HTTPS required). */
export function normalizeSiteUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== "https:" || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)) return null;
    return `https://${url.hostname.toLowerCase()}${url.port ? `:${url.port}` : ""}`;
  } catch {
    return null;
  }
}

/** Free text → URL slug: lowercase, no accents, words joined by "-". */
export function slugify(input: string): string {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9/]+/g, "-").replace(/\/+/g, "/").replace(/-+/g, "-").replace(/(^[-/]+)|([-/]+$)/g, "").replace(/-\//g, "/").replace(/\/-/g, "/").slice(0, 120);
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/;

export function pageUrl(siteUrl: string, slug: string): string {
  return `${siteUrl}/${slug}`;
}

export type SeoCheck = { id: string; label: string; ok: boolean; detail: string };

/** Checks shown next to the preview. Limits follow common search-result truncation (title ~60, description ~160 characters). */
export function seoChecklist(input: { siteUrl: string | null; slug: string; title: string; metaDescription: string; description: string; imageUrl: string; priceCents: number | null; currency: string | null }): SeoCheck[] {
  const t = input.title.trim().length;
  const m = input.metaDescription.trim().length;
  const d = input.description.trim().length;
  return [
    { id: "site", label: "Endereço do site com https", ok: Boolean(input.siteUrl), detail: input.siteUrl ? input.siteUrl : "Informe o domínio do seu site (precisa ter https)." },
    { id: "slug", label: "Endereço da página válido", ok: SLUG_PATTERN.test(input.slug), detail: SLUG_PATTERN.test(input.slug) ? `/${input.slug}` : "Use só letras minúsculas, números e hífen." },
    { id: "title", label: "Título entre 30 e 60 letras", ok: t >= 30 && t <= 60, detail: `${t} letra(s)${t > 60 ? " — o Google corta o excesso" : t < 30 ? " — curto demais para explicar a página" : ""}` },
    { id: "meta", label: "Descrição de busca entre 70 e 160 letras", ok: m >= 70 && m <= 160, detail: `${m} letra(s)${m > 160 ? " — o Google corta o excesso" : m < 70 ? " — curta demais" : ""}` },
    { id: "body", label: "Texto da página com pelo menos 300 letras", ok: d >= 300, detail: `${d} letra(s). Páginas com pouco texto costumam aparecer menos.` },
    { id: "image", label: "Imagem com https (opcional)", ok: !input.imageUrl.trim() || /^https:\/\//i.test(input.imageUrl.trim()), detail: input.imageUrl.trim() ? "Imagem informada." : "Sem imagem: a página funciona, mas fica sem foto nos resultados." },
    { id: "price", label: "Preço e moeda juntos (opcional)", ok: (input.priceCents == null) === (input.currency == null), detail: input.priceCents != null && input.currency ? "Preço entra nos dados estruturados." : "Sem preço: os dados estruturados não mostram oferta." },
  ];
}

/** One sitemap per site, from the saved pages. */
export function sitemapsBySite(pages: { site_url: string; slug: string }[]): { siteUrl: string; urls: string[]; xml: string }[] {
  const bySite = new Map<string, string[]>();
  for (const p of pages) bySite.set(p.site_url, [...(bySite.get(p.site_url) ?? []), pageUrl(p.site_url, p.slug)]);
  return [...bySite.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([siteUrl, urls]) => {
    const unique = [...new Set(urls)].sort();
    return { siteUrl, urls: unique, xml: buildSitemapXml(unique) };
  });
}

/** Full HTML with the JSON-LD block, ready to upload to the user's own hosting. */
export function buildPageFile(build: SeoBuild): string {
  const jsonLd = `<script type="application/ld+json">${JSON.stringify(build.schema).replace(/</g, "\\u003c")}</script>`;
  return build.html.replace("</head>", `${jsonLd}</head>`);
}
