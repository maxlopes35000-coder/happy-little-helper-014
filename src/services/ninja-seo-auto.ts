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
