/**
 * Shopify (catalog NP-INT-044): connected with keys pasted by the owner, never a login button.
 * Since 1 Jan 2026 Shopify no longer lets stores create admin "custom apps" with a fixed token; new apps
 * come from the Dev Dashboard and trade Client ID + Client secret for a 24h token (client credentials).
 * Old custom apps keep their fixed Admin API token, so both are accepted.
 * Pure: the server reads which names exist and calls Shopify; this module only decides.
 */

export const SHOPIFY_API_VERSION = "2026-10";

export const SHOPIFY_ENV = {
  domain: "SHOPIFY_STORE_DOMAIN",
  clientId: "SHOPIFY_CLIENT_ID",
  clientSecret: "SHOPIFY_CLIENT_SECRET",
  legacyToken: "SHOPIFY_ADMIN_ACCESS_TOKEN",
} as const;

/** "minhaloja", "https://minhaloja.myshopify.com/admin" → "minhaloja.myshopify.com". Custom domains are refused. */
export function normalizeShopDomain(input: string | undefined | null): string | null {
  let value = String(input ?? "").trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^https?:\/\//, "").split(/[/?#]/)[0] ?? "";
  if (!value.includes(".")) value = `${value}.myshopify.com`;
  return /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/.test(value) ? value : null;
}

export type ShopifyAuthPlan =
  | { kind: "client_credentials"; domain: string }
  | { kind: "legacy_token"; domain: string }
  | { kind: "missing"; missing: string[]; invalidDomain: boolean };

/** Which way to authenticate, given which secret names exist (and the raw domain value). */
export function planShopifyAuth(present: ReadonlySet<string>, rawDomain: string | undefined): ShopifyAuthPlan {
  const domain = normalizeShopDomain(rawDomain);
  const hasClient = present.has(SHOPIFY_ENV.clientId) && present.has(SHOPIFY_ENV.clientSecret);
  const hasLegacy = present.has(SHOPIFY_ENV.legacyToken);
  if (domain && hasClient) return { kind: "client_credentials", domain };
  if (domain && hasLegacy) return { kind: "legacy_token", domain };
  const missing: string[] = [];
  if (!present.has(SHOPIFY_ENV.domain)) missing.push(SHOPIFY_ENV.domain);
  if (!hasClient && !hasLegacy) {
    if (!present.has(SHOPIFY_ENV.clientId)) missing.push(SHOPIFY_ENV.clientId);
    if (!present.has(SHOPIFY_ENV.clientSecret)) missing.push(SHOPIFY_ENV.clientSecret);
  }
  return { kind: "missing", missing, invalidDomain: present.has(SHOPIFY_ENV.domain) && !domain };
}

export type ShopifyVerdict = { status: "connected" | "error"; reason?: string; shopName?: string };

/** Reads the answer of the real check ({ shop { name } }). Only a 200 with a shop name counts as connected. */
export function shopifyVerdict(step: "token" | "shop", httpStatus: number, body: unknown): ShopifyVerdict {
  const shopName = (body as { data?: { shop?: { name?: unknown } } } | null)?.data?.shop?.name;
  if (step === "shop" && httpStatus === 200 && typeof shopName === "string" && shopName) return { status: "connected", shopName };
  if (httpStatus === 401 || httpStatus === 403) {
    return {
      status: "error",
      reason: step === "token"
        ? `Shopify recusou o Client ID/Client secret (HTTP ${httpStatus}). Confira se o app foi instalado na loja e se as chaves são do mesmo app.`
        : `Shopify recusou o acesso (HTTP ${httpStatus}). Confira se o app tem a permissão de leitura de pedidos e produtos e se foi instalado na loja.`,
    };
  }
  if (httpStatus === 404) return { status: "error", reason: "Loja não encontrada (HTTP 404). Confira o endereço .myshopify.com da loja." };
  if (httpStatus === 429) return { status: "error", reason: "Shopify pediu para esperar (HTTP 429). Tente de novo em alguns minutos." };
  if (httpStatus === 200) return { status: "error", reason: "Shopify respondeu sem o nome da loja. Confira as permissões do app." };
  return { status: "error", reason: `Shopify respondeu HTTP ${httpStatus} na verificação.` };
}
