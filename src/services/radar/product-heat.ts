/** Radar — pure rules for the "Produtos vendendo bem" layer. No number without a real row. */

export const PRODUCT_PLATFORMS = ["hotmart", "kiwify", "amazon", "shopee", "aliexpress", "outro"] as const;
export type ProductPlatform = (typeof PRODUCT_PLATFORMS)[number];
export const PLATFORM_LABEL: Record<ProductPlatform, string> = { hotmart: "Hotmart", kiwify: "Kiwify", amazon: "Amazon", shopee: "Shopee", aliexpress: "AliExpress", outro: "Outra" };

/** Default "low ticket" ceiling, in the product's own currency (never converted). */
export const DEFAULT_LOW_TICKET_MAX = 30;

export type RadarProduct = {
  id: string; platform: string; product_kind: "info" | "fisico"; country_code: string; title: string;
  price: number | null; currency: string | null; commission_pct: number | null; affiliate_url: string | null;
  sales_signal: number | null; origin: "OBSERVED" | "MANUAL";
};

export function isLowTicket(p: Pick<RadarProduct, "price">, max = DEFAULT_LOW_TICKET_MAX): boolean {
  return p.price != null && p.price > 0 && p.price <= max;
}

/** Info products first (user focus), then by sales signal; products without signal last. */
export function rankProducts<T extends Pick<RadarProduct, "product_kind" | "sales_signal">>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    if (a.product_kind !== b.product_kind) return a.product_kind === "info" ? -1 : 1;
    return (b.sales_signal ?? -1) - (a.sales_signal ?? -1);
  });
}

export type Competition = { state: "pouca" | "alta" | "sem_base"; reason: string };

/**
 * "Pouca concorrência" only when there IS measured demand (interest signals) and few products are registered.
 * Without demand data we say so instead of guessing.
 */
export function competitionFor(demandSignals: number, productCount: number): Competition {
  if (demandSignals <= 0) return { state: "sem_base", reason: "Sem dado de procura neste país para comparar." };
  if (productCount <= 2) return { state: "pouca", reason: `${demandSignals} sinal(is) de procura e só ${productCount} produto(s) registrado(s).` };
  return { state: "alta", reason: `${productCount} produtos registrados para ${demandSignals} sinal(is) de procura.` };
}

export type ProductRowInput = { platform: string; product_kind: string; country_code: string; title: string; price?: number | null | undefined; currency?: string | null | undefined; commission_pct?: number | null | undefined; affiliate_url?: string | null | undefined };
export type ValidProductRow = { platform: ProductPlatform; product_kind: "info" | "fisico"; country_code: string; title: string; price: number | null; currency: string | null; commission_pct: number | null; affiliate_url: string | null };

export function validateProductRow(r: ProductRowInput): { ok: true; row: ValidProductRow } | { ok: false; message: string } {
  const title = r.title?.trim();
  if (!title) return { ok: false, message: "Informe o nome do produto." };
  const platform = (PRODUCT_PLATFORMS as readonly string[]).includes(r.platform) ? (r.platform as ProductPlatform) : null;
  if (!platform) return { ok: false, message: "Plataforma desconhecida." };
  const cc = r.country_code?.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc ?? "")) return { ok: false, message: "País inválido." };
  if (r.price != null && (!Number.isFinite(r.price) || r.price < 0)) return { ok: false, message: "Preço inválido." };
  if (r.commission_pct != null && (!Number.isFinite(r.commission_pct) || r.commission_pct < 0 || r.commission_pct > 100)) return { ok: false, message: "Comissão deve ficar entre 0 e 100%." };
  const url = r.affiliate_url?.trim() || null;
  if (url && !/^https:\/\//i.test(url)) return { ok: false, message: "O link precisa começar com https://" };
  return { ok: true, row: { platform, product_kind: r.product_kind === "fisico" ? "fisico" : "info", country_code: cc!, title: title.slice(0, 300), price: r.price ?? null, currency: r.currency?.trim().toUpperCase() || null, commission_pct: r.commission_pct ?? null, affiliate_url: url } };
}

export function productKey(r: Pick<ValidProductRow, "platform" | "country_code" | "title">): string {
  return `${r.platform}:${r.country_code}:${r.title.toLowerCase().replace(/\s+/g, " ").trim()}`;
}

/** Official Meta Ad Library search link (public, no token). */
export function adLibraryUrl(term: string, iso2: string): string {
  const q = new URLSearchParams({ active_status: "active", ad_type: "all", country: iso2.toUpperCase(), q: term, search_type: "keyword_unordered", media_type: "all" });
  return `https://www.facebook.com/ads/library/?${q.toString()}`;
}

/** Cheap stable hash for the translation cache key. */
export function textHash(text: string, lang = "pt-BR"): string {
  let h = 5381;
  const s = `${lang}|${text}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${h.toString(36)}-${s.length}`;
}
